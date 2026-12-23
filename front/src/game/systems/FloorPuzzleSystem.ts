import * as Phaser from "phaser";

import type { DialogueLine } from "../../shared/dialogue/speakerLine";
import { AudioManager } from "../audio";
import { GameEvents } from "../constants/GameEvents";
import { LayoutConfig } from "../constants/LayoutConfig";
import {
  type FloorContent,
  type FloorVariant,
  variantAnswers,
} from "../data/FloorContent";
import type { FloorMission } from "../data/MissionRegistry";
import { CarryableItem } from "../objects/interactives/CarryableItem";
import { DraggableItem } from "../objects/interactives/DraggableItem";
import type { ProgressionWhere } from "../types/AnalyticsTypes";
import { InteractiveType } from "../types/InteractiveTypes";
import { TiledUtils } from "../utils/TiledUtils";
import { analytics } from "./AnalyticsSystem";
import {
  chargerMarkTexture,
  chipFitScale,
  chipSlot,
  chipTexture,
  nearestWithin,
  pickVariant,
  switchColor,
  switchSheet,
} from "./floorPuzzle";
import type { HintTarget } from "./HintKeySystem";
import { type GuideStage, guideLines } from "./mariaGuide";
import type {
  PlaceholderInstance,
  PlaceholderSystem,
} from "./PlaceholderSystem";
import { getInteractionConfig } from "./placeholderInteraction";

// Same reach as the repair placeholders.
const INTERACTION_RANGE = 120;
// How long a wrong switch stays red before it turns back off.
const WRONG_SWITCH_HOLD_MS = 400;
const ANIM_FRAME_RATE = 10;
const TERMINAL_ON_SHEET = "repair_terminal_turning_on";
const TERMINAL_SOLVED_SHEET = "repair_terminal_solved";
const CHARGER_OFF = "charger_base_off";
const CHARGER_ON = "charger_base_on";
const CHARGER_CHIP_OFF = "charger_base_chip_off";
const CHARGER_CHIP_ON = "charger_base_chip_on";
// How close to a charger the kiosk must be let go to dock on it. Same snap
// distance as the PlaceholderSystem.
const DOCK_RANGE = 150;
// Where a docked kiosk stands, in pixels of the charger art: the cradle sits
// 2px left of the center, and its floor 7px above the bottom.
const DOCK_OFFSET_X = -2;
const DOCK_LIFT = 7;
// How close to the socket the player's feet must be to insert a chip.
// Same reach as picking one up.
const INSERT_RANGE = 150;
// A wrong chip hops out to the right, away from the terminal, in px/s.
const EJECT_VELOCITY = { x: 400, y: -900 };
// Between the charger (9) and the terminal (10), so the cradle hides its foot.
const SEATED_DEPTH = 9.5;
// Bobbing arrow over each charger while the player holds the kiosk.
const ARROW_SHEET = "arrow_indicator";
// Gap between the charger's top and the arrow, in pixels of the charger art.
const ARROW_GAP = 2;
// Over the grabbed kiosk (11), so pushing it past a charger never hides it.
const ARROW_DEPTH = 12;

function spriteTop(sprite: Phaser.GameObjects.Sprite): number {
  return sprite.y - sprite.displayHeight * sprite.originY;
}

/** What the puzzle needs from the scene that owns it. */
export interface FloorPuzzleHooks {
  /** Whether Maria has handed the mission out, which unlocks the puzzle. */
  missionStarted(missionId: string): boolean;
  recordFloorError(floorIndex: number): void;
  completeFloor(floorIndex: number): void;
  completeRepair(floorIndex: number, wrongValidations: number): void;
  shake(): void;
  /**
   * Sof-IA spends AI tokens to turn the terminal on. `at` is the top of the
   * terminal, where the spend shows. `floor` is the terminal's floor.
   */
  spendAiTokens(
    amount: number,
    at: { x: number; y: number },
    floor: number,
  ): void;
  /** The level the floor belongs to, for the analytics events. */
  levelId: string;
}

interface SwitchEntry {
  /** Tiled name, e.g. "SW_1". */
  name: string;
  sprite: Phaser.GameObjects.Sprite;
  sheet: string;
  correct: boolean;
  busy: boolean;
  /** A right switch already flipped. It stays on and stops answering. */
  on: boolean;
}

interface ChargerEntry {
  /** Tiled name, e.g. "CH_1". */
  name: string;
  /** Where the charger stands: the bottom center of its art. */
  x: number;
  y: number;
  base: Phaser.GameObjects.Image;
  mark: Phaser.GameObjects.Image;
  /** Shown over the charger while the player holds the kiosk. */
  arrow: Phaser.GameObjects.Sprite | null;
  correct: boolean;
}

interface ChipEntry {
  item: CarryableItem;
  correct: boolean;
}

/**
 * The charger without a mark: where the fixed terminal stands. On a floor
 * with chips it has the socket a chip goes into.
 */
interface SlotEntry {
  /** Where the charger stands: the bottom center of its art. */
  x: number;
  y: number;
  scale: number;
  base: Phaser.GameObjects.Image;
  socket: boolean;
}

/**
 * A floor whose repair terminal starts off. Maria gives the clues, and only
 * the right switch powers the terminal on. When the variant lists more than
 * one color, every right switch has to be on: each stays on once flipped,
 * and the last one powers the terminal on. A pushable terminal powers on
 * when the player docks it on the right charger instead. A fixed terminal
 * can stand on a charger, which lights up with it. With a socket in that
 * charger, the player carries the right chip of several to it. The
 * switches, chargers and socket only answer once Maria hands the floor's
 * mission out. The right switch color, charger mark or chip mark is
 * drawn once per level load from the variants of the floor's JSON. A floor
 * without variants has no challenge. Its terminal powers on when the player
 * flips one of its switches, which scores nothing and counts no error. A
 * floor with a boss powers it on once the boss is beaten, and the boss's
 * switches belong to the boss, whatever terminal they name. Without either,
 * it powers on as soon as the mission starts.
 */
export class FloorPuzzleSystem {
  private scene: Phaser.Scene;
  private placeholders: PlaceholderSystem;
  private content: FloorContent;
  private mission: FloorMission | undefined;
  private hooks: FloorPuzzleHooks;
  private readonly floorIndex: number;
  /** The drawn variant, or undefined on a floor without a challenge. */
  private readonly variant: FloorVariant | undefined;
  private switches: SwitchEntry[] = [];
  private chargers: ChargerEntry[] = [];
  private chips: ChipEntry[] = [];
  private slot: SlotEntry | null = null;
  private terminal: PlaceholderInstance | null = null;
  /** The terminal's sprite when the map makes it pushable. */
  private kiosk: DraggableItem | null = null;
  /** Tiled name of the charger the kiosk docked on. */
  private dockedTo: string | null = null;
  private solved = false;
  private attempts = 0;
  private errors = 0;
  private cluesOpened = 0;
  /** First talk with Maria on this floor, in ms, for the floor's duration. */
  private startedAt: number | null = null;
  /** Tiled names of the switches a boss of the level fires its lasers with. */
  private readonly bossSwitches: ReadonlySet<string>;

  constructor(
    scene: Phaser.Scene,
    placeholders: PlaceholderSystem,
    content: FloorContent,
    mission: FloorMission | undefined,
    hooks: FloorPuzzleHooks,
    bossSwitches: ReadonlySet<string> = new Set(),
  ) {
    this.scene = scene;
    this.bossSwitches = bossSwitches;
    this.placeholders = placeholders;
    this.content = content;
    this.mission = mission;
    this.hooks = hooks;
    this.floorIndex = content.floor - 1;
    this.variant = content.variants ? pickVariant(content.variants) : undefined;
  }

  /**
   * Spawns the switches and chargers tied to the floor's terminal
   * and turns the terminal off. They are found by their Tiled class in any
   * object layer. Returns false when the map has no such terminal, and the
   * floor then plays without the puzzle.
   *
   * The art is drawn at tile density, so without a Tiled `scale` it scales
   * like the map.
   */
  register(
    objectLayers: Phaser.Tilemaps.ObjectLayer[],
    mapScale: number = LayoutConfig.GAME.MAP_SCALE,
  ): boolean {
    this.terminal = this.placeholders.getPlaceholderByInstanceId(
      this.content.terminal,
    );
    if (!this.terminal) {
      console.warn(
        `[FloorPuzzleSystem] Terminal "${this.content.terminal}" is not on the map`,
      );
      return false;
    }

    for (const obj of this.objectsFor(objectLayers, "Switch")) {
      if (this.bossSwitches.has(obj.name)) continue;
      this.registerSwitch(obj, mapScale);
    }
    // Only a floor with chips has the socket. They come after the
    // chargers, since a chip is drawn to fit the socket.
    const chips = this.objectsFor(objectLayers, "Chip");
    for (const obj of this.objectsFor(objectLayers, "Charger")) {
      this.registerCharger(obj, mapScale, chips.length > 0);
    }
    for (const obj of chips) {
      this.registerChip(obj, mapScale);
    }

    const sprite = this.terminal.hintSprite;
    this.kiosk = sprite instanceof DraggableItem ? sprite : null;
    if (this.kiosk) {
      this.scene.events.on("item-grabbed", this.onGrab, this);
    }
    if (
      this.slot &&
      !this.kiosk &&
      sprite instanceof Phaser.GameObjects.Sprite
    ) {
      this.standFixedTerminalOnSlot(sprite, this.slot);
    }
    this.reportMapGaps();

    // Locked but still drawn: the first frame of the sheet is the off kiosk.
    this.terminal.isLocked = true;

    if (!this.variant && this.switches.length === 0 && !this.content.boss) {
      this.scene.events.on(
        GameEvents.MISSION_STATUS_CHANGED,
        this.openIfStarted,
        this,
      );
      this.openIfStarted();
    }
    return true;
  }

  /**
   * Names what the map lacks for the floor to be solvable, since a missing
   * Tiled property otherwise just leaves the terminal off for good.
   */
  private reportMapGaps() {
    const where = `[FloorPuzzleSystem] Floor ${this.content.floor} (${this.content.terminal}):`;
    if (this.chargers.length > 0 && !this.kiosk) {
      console.error(`${where} has chargers, but the terminal is not pushable`);
    }
    if (this.kiosk && this.chargers.length === 0) {
      console.error(
        `${where} the terminal is pushable, but no Charger has its placeholder_id`,
      );
    }
    if (this.slot?.socket && !this.content.carryingPortalLines) {
      console.error(
        `${where} has chips, so its JSON needs carryingPortalLines for the portal`,
      );
    }
    if (!this.slot && this.chips.length > 0) {
      console.error(
        `${where} has chips, but no Charger without a mark holds the socket`,
      );
    }
    const targets = [...this.switches, ...this.chargers, ...this.chips];
    if (this.variant && !targets.some((target) => target.correct)) {
      console.error(
        `${where} no Switch, Charger or Chip answers "${variantAnswers(this.variant).join(", ")}"`,
      );
    }
    const answers = this.variant ? variantAnswers(this.variant) : [];
    if (answers.length > 1) {
      if (this.chargers.length > 0 || this.chips.length > 0) {
        console.error(
          `${where} lists ${answers.length} answers, but only switches take more than one`,
        );
      }
      const right = this.switches.filter((entry) => entry.correct).length;
      if (right < answers.length) {
        console.error(
          `${where} lists ${answers.length} switch colors, but only ${right} switches match them`,
        );
      }
    }
  }

  private objectsFor(
    layers: Phaser.Tilemaps.ObjectLayer[],
    type: string,
  ): Phaser.Types.Tilemaps.TiledObject[] {
    return layers.flatMap((layer) =>
      layer.objects.filter(
        (obj) =>
          obj.type === type &&
          TiledUtils.getProperty(obj, "placeholder_id") ===
            this.content.terminal,
      ),
    );
  }

  private registerSwitch(
    obj: Phaser.Types.Tilemaps.TiledObject,
    mapScale: number,
  ) {
    const texture = TiledUtils.getProperty(obj, "texture") as
      | string
      | undefined;
    if (!texture) {
      console.warn(`[FloorPuzzleSystem] Switch "${obj.name}" has no texture`);
      return;
    }
    const rawScale = TiledUtils.getProperty(obj, "scale");
    const scaled = TiledUtils.scaleCoords(obj, mapScale);
    const color = switchColor(texture);
    // On a floor without a challenge, any switch powers the terminal on.
    const correct = this.variant ? this.isAnswer(color) : true;
    const sheet = switchSheet(color, correct);
    this.ensureAnim(sheet);

    // Origin at the base, so the Tiled point is where the switch stands.
    const sprite = this.scene.add
      .sprite(scaled.x, scaled.y, sheet, 0)
      .setOrigin(0.5, 1)
      .setScale(rawScale !== undefined ? Number(rawScale) : mapScale)
      .setDepth(10);

    this.switches.push({
      name: obj.name,
      sprite,
      sheet,
      correct,
      busy: false,
      on: false,
    });
  }

  private registerCharger(
    obj: Phaser.Types.Tilemaps.TiledObject,
    mapScale: number,
    socket: boolean,
  ) {
    const mark = TiledUtils.getProperty(obj, "mark");
    // A charger without a mark is the one the fixed terminal stands on.
    if (typeof mark !== "string" || mark === "") {
      this.registerSlot(obj, mapScale, socket);
      return;
    }
    const rawScale = TiledUtils.getProperty(obj, "scale");
    const scale = rawScale !== undefined ? Number(rawScale) : mapScale;
    const { x, y } = TiledUtils.scaleCoords(obj, mapScale);

    // Origin at the base, so the Tiled point is where the charger stands.
    // The mark is a layer of the charger's size drawn over it, and both stay
    // behind the kiosk.
    const layer = (texture: string) =>
      this.scene.add
        .image(x, y, texture)
        .setOrigin(0.5, 1)
        .setScale(scale)
        .setDepth(9);
    const base = layer(CHARGER_OFF);
    const markLayer = layer(chargerMarkTexture(mark));
    const arrow = this.scene.textures.exists(ARROW_SHEET)
      ? this.scene.add
          .sprite(x, y - base.displayHeight - ARROW_GAP * scale, ARROW_SHEET, 0)
          .setOrigin(0.5, 1)
          .setScale(scale)
          .setDepth(ARROW_DEPTH)
          .setVisible(false)
      : null;

    this.chargers.push({
      name: obj.name,
      x,
      y,
      base,
      mark: markLayer,
      arrow,
      correct: this.isAnswer(mark),
    });
  }

  private registerSlot(
    obj: Phaser.Types.Tilemaps.TiledObject,
    mapScale: number,
    socket: boolean,
  ) {
    if (this.slot) {
      console.warn(
        `[FloorPuzzleSystem] Charger "${obj.name}" is a second charger without a mark, and is ignored`,
      );
      return;
    }
    const rawScale = TiledUtils.getProperty(obj, "scale");
    const scale = rawScale !== undefined ? Number(rawScale) : mapScale;
    const { x, y } = TiledUtils.scaleCoords(obj, mapScale);

    const base = this.scene.add
      .image(x, y, socket ? CHARGER_CHIP_OFF : CHARGER_OFF)
      .setOrigin(0.5, 1)
      .setScale(scale)
      .setDepth(9);
    this.slot = { x, y, scale, base, socket };
  }

  /**
   * A chip the player can carry. It stands on its Tiled point and, without
   * a `scale`, is drawn as tall as the socket it goes into.
   */
  private registerChip(
    obj: Phaser.Types.Tilemaps.TiledObject,
    mapScale: number,
  ) {
    const mark = TiledUtils.getProperty(obj, "mark");
    if (typeof mark !== "string" || mark === "") {
      console.warn(`[FloorPuzzleSystem] Chip "${obj.name}" has no mark`);
      return;
    }
    const texture = chipTexture(mark);
    if (!this.scene.textures.exists(texture)) {
      console.warn(
        `[FloorPuzzleSystem] Chip "${obj.name}" has no texture "${texture}"`,
      );
      return;
    }
    const rawScale = TiledUtils.getProperty(obj, "scale");
    const { x, y } = TiledUtils.scaleCoords(obj, mapScale);

    const item = new CarryableItem(this.scene, {
      x,
      y,
      texture,
      id: obj.name,
      name: obj.name,
      type: InteractiveType.CHIP,
    });
    item.setOrigin(0.5, 1);
    item.setScale(
      rawScale !== undefined
        ? Number(rawScale)
        : chipFitScale(item.height, this.slot?.scale ?? mapScale),
    );
    item.setDepth(10);

    this.chips.push({ item, correct: this.isAnswer(mark) });
  }

  /**
   * Whether a portal must refuse the player, who carries `carried`. It does
   * for this floor's chips, and Maria asks to drop it. The lines come out
   * over the chip, so the bubble leaves it in view. Saying them is what
   * keeps the same E press from dropping the chip in the portal.
   */
  blockPortal(carried: CarryableItem | null): boolean {
    if (!carried || !this.ownsChip(carried)) return false;
    const lines = this.content.carryingPortalLines;
    if (lines) {
      this.say(lines, {
        x: carried.x,
        y: carried.y - carried.displayHeight,
      });
    }
    return true;
  }

  /** Whether `item` is one of this floor's chips. */
  ownsChip(item: CarryableItem | null): boolean {
    return item !== null && this.chips.some((entry) => entry.item === item);
  }

  /** The chips of the floor, for the scene to let the player carry. */
  carryables(): CarryableItem[] {
    return this.chips.map(({ item }) => item);
  }

  /**
   * Seats a fixed terminal on the charger with the socket, and moves the
   * point where the player interacts with it down to the floor.
   */
  private standFixedTerminalOnSlot(
    sprite: Phaser.GameObjects.Sprite,
    slot: SlotEntry,
  ) {
    this.standOn(sprite, slot.x, slot.y, slot.scale);
    if (this.terminal) {
      this.terminal.area.centerX = sprite.x;
      this.terminal.area.centerY = slot.y;
    }
  }

  /** Stands a terminal on a charger: its base on the cradle's floor. */
  private standOn(
    sprite: Phaser.GameObjects.Sprite,
    x: number,
    y: number,
    scale: number,
  ) {
    sprite
      .setOrigin(0.5, 1)
      .setPosition(x + DOCK_OFFSET_X * scale, y - DOCK_LIFT * scale);
  }

  /**
   * Animation over every frame of the sheet. With the default `repeat` of 0
   * it plays once and holds the last frame; -1 loops it.
   */
  private ensureAnim(sheet: string, repeat = 0): string {
    const key = `${sheet}_anim`;
    if (!this.scene.anims.exists(key) && this.scene.textures.exists(sheet)) {
      this.scene.anims.create({
        key,
        frames: this.scene.anims.generateFrameNumbers(sheet),
        frameRate: ANIM_FRAME_RATE,
        repeat,
      });
    }
    return key;
  }

  hintTargets(): HintTarget[] {
    const isOpen = () => this.isStarted() && !this.solved;
    const switchTargets = this.switches.map((entry) => ({
      get x() {
        return entry.sprite.x;
      },
      get y() {
        return entry.sprite.y;
      },
      get interactionY() {
        return entry.sprite.y;
      },
      get displayHeight() {
        return entry.sprite.displayHeight;
      },
      get hintY() {
        return spriteTop(entry.sprite);
      },
      get active() {
        return isOpen() && !entry.busy && !entry.on;
      },
      interactionDistance: INTERACTION_RANGE,
    }));

    // The socket answers only while a chip is in hand.
    const slotTargets: HintTarget[] = [];
    const slot = this.slot;
    if (slot?.socket) {
      const socket = chipSlot(slot.x, slot.y, slot.scale);
      const chips = this.chips;
      slotTargets.push({
        x: socket.x,
        y: socket.bottom,
        interactionY: slot.y,
        displayHeight: socket.height,
        hintY: socket.bottom - socket.height,
        get active() {
          return isOpen() && chips.some(({ item }) => item.isCarried);
        },
        interactionDistance: INSERT_RANGE,
        whileCarrying: true,
      });
    }

    // The terminal gets no hint while off. Once on, the repair hint takes
    // over. A pushable terminal gets the grab hint of every draggable, and a
    // chip the hint of every carryable.
    return [...switchTargets, ...slotTargets];
  }

  /**
   * The interaction in reach of the player's feet, or null. The terminal
   * only answers here while it is off; after that it is a regular repair.
   */
  findInteraction(x: number, footY: number): (() => void) | null {
    const candidates: {
      x: number;
      y: number;
      range: number;
      run: () => void;
    }[] = [];

    if (this.isStarted() && !this.solved) {
      for (const entry of this.switches) {
        if (entry.busy || entry.on) continue;
        candidates.push({
          x: entry.sprite.x,
          y: entry.sprite.y,
          range: INTERACTION_RANGE,
          run: () => this.flip(entry),
        });
      }
    }

    // A pushable terminal takes E to be grabbed, so only a fixed one talks
    // while off.
    const terminal = this.terminal;
    const offLines = this.content.poweredOffLines;
    if (terminal?.isLocked && !this.solved && !this.kiosk && offLines) {
      const point = this.placeholders.getInteractionPoint(terminal);
      candidates.push({
        x: point.x,
        y: point.y,
        range: getInteractionConfig(terminal.type).range,
        run: () => this.say(offLines, point),
      });
    }

    let nearest: (() => void) | null = null;
    let nearestDist = Number.POSITIVE_INFINITY;
    for (const c of candidates) {
      const dist = Phaser.Math.Distance.Between(x, footY, c.x, c.y);
      if (dist < c.range && dist < nearestDist) {
        nearest = c.run;
        nearestDist = dist;
      }
    }
    return nearest;
  }

  /**
   * Answers the release of a draggable. Returns true when it is this floor's
   * kiosk, so the scene skips its generic drop. Let go away from the
   * chargers, the kiosk just stays there. On the wrong charger it stays off
   * and loose, and the floor counts an error. On the right one it docks and
   * powers on.
   */
  handleDrop(
    item: DraggableItem | CarryableItem,
    feet?: { x: number; y: number },
  ): boolean {
    const chip = this.chips.find((entry) => entry.item === item);
    if (chip) {
      this.dropChip(chip, feet);
      return true;
    }

    const kiosk = this.kiosk;
    if (!kiosk || item !== kiosk) return false;
    this.showArrows(false);
    if (this.solved) return true;

    // Before Maria hands the mission out, the chargers do not answer.
    const charger = this.isStarted()
      ? nearestWithin(kiosk.x, kiosk.y, this.chargers, DOCK_RANGE)
      : undefined;
    if (charger) {
      this.recordAttempt(charger.correct, [charger.name]);
      if (charger.correct) {
        this.dock(kiosk, charger);
        this.powerOn();
      }
    }

    // The repair opens from the terminal's area, so it follows the kiosk.
    if (this.terminal) this.terminal.area.centerX = kiosk.x;
    return true;
  }

  /**
   * The arrows point at the chargers while the player holds the kiosk, even
   * before Maria hands the mission out.
   */
  private onGrab(item: DraggableItem) {
    if (item === this.kiosk && !this.solved) this.showArrows(true);
  }

  private showArrows(visible: boolean) {
    for (const { arrow } of this.chargers) {
      if (!arrow) continue;
      arrow.setVisible(visible);
      if (visible) arrow.play(this.ensureAnim(ARROW_SHEET, -1));
      else arrow.stop();
    }
  }

  /**
   * Answers the release of a chip, which is claimed wherever it lands. The
   * insert is judged from the player's feet, because the chip is still
   * above her head when she lets go. Away from the socket it just falls. On
   * the wrong chip the floor counts an error and the chip hops out, and
   * the right one seats and powers the terminal on.
   */
  private dropChip(
    chip: ChipEntry,
    feet: { x: number; y: number } | undefined,
  ) {
    // Before Maria hands the mission out, the socket does not answer.
    const slot = this.slot;
    if (this.solved || !slot || !feet || !this.isStarted()) return;
    const socket = chipSlot(slot.x, slot.y, slot.scale);
    if (Math.hypot(socket.x - feet.x, slot.y - feet.y) >= INSERT_RANGE) return;

    this.recordAttempt(chip.correct, [chip.item.itemId]);
    if (!chip.correct) {
      this.eject(chip.item, socket.x, socket.bottom);
      return;
    }
    this.seat(chip.item, socket);
    this.powerOn();
  }

  /** The wrong chip hops out of the socket, away from the terminal. */
  private eject(item: CarryableItem, x: number, y: number) {
    const body = item.body as Phaser.Physics.Arcade.Body | null;
    if (!body) return;
    body.reset(x, y);
    body.setVelocity(EJECT_VELOCITY.x, EJECT_VELOCITY.y);
  }

  /**
   * The right chip fills the socket. Nothing picks it up again, and the
   * other chips stop answering. The charger lights up with the terminal.
   * The chip grows as tall as the socket and keeps its proportions, so its
   * body fills the socket and its pins rest on the frame.
   */
  private seat(item: CarryableItem, socket: ReturnType<typeof chipSlot>) {
    item.disableInteractive();
    item.disableBody(false, false);
    item
      .setPosition(socket.x, socket.bottom)
      .setScale(socket.height / item.height)
      .setDepth(SEATED_DEPTH);
    for (const other of this.chips) other.item.disableInteractive();
  }

  get floor(): number {
    return this.content.floor;
  }

  get missionId(): string | undefined {
    return this.mission?.missionId;
  }

  /** A floor without a mission has nothing to hand out, so it starts open. */
  isStarted(): boolean {
    const missionId = this.mission?.missionId;
    return missionId === undefined || this.hooks.missionStarted(missionId);
  }

  isSolved(): boolean {
    return this.solved;
  }

  isRepaired(): boolean {
    return this.terminal?.isFilled === true;
  }

  dockedCharger(): string | null {
    return this.dockedTo;
  }

  /** What Maria says on this floor at a stage. See `guideLines`. */
  lines(
    stage: GuideStage,
    news: boolean,
    introLines: readonly DialogueLine[] = [],
  ): DialogueLine[] {
    return guideLines(stage, news, this.content, this.variant, introLines);
  }

  /** What Maria says the first time she hands a mission out, on the level's first floor. */
  introLines(): DialogueLine[] {
    return this.content.intro ?? [];
  }

  /** What Sof-IA says once the level is complete, on the level's last floor. */
  outroLines(): DialogueLine[] {
    return this.content.outro ?? [];
  }

  lockedPortalLines(): DialogueLine[] | undefined {
    return this.content.lockedPortalLines;
  }

  /** AI tokens the terminal costs. The portal up to this floor asks them. */
  tokenCost(): number | undefined {
    return this.content.tokenCost;
  }

  /** What Sof-IA says by the portal up while tokens are short. */
  tokenPortalLines(): DialogueLine[] | undefined {
    return this.content.tokenPortalLines;
  }

  /** Counts a talk with Maria on this floor. */
  trackClueOpened(clueId: string) {
    this.cluesOpened += 1;
    this.markStarted();
    analytics.clueOpen({
      level_id: this.hooks.levelId,
      floor: this.content.floor,
      clue_id: clueId,
      open_count: this.cluesOpened,
    });
  }

  private get progressionWhere(): ProgressionWhere {
    return {
      level_id: this.hooks.levelId,
      step: "puzzle",
      floor: this.content.floor,
    };
  }

  /**
   * The floor starts at the first talk with Maria, or at the first try
   * when the player skips her.
   */
  private markStarted() {
    if (this.startedAt !== null) return;
    this.startedAt = Date.now();
    analytics.start(this.progressionWhere);
  }

  private say(lines: DialogueLine[], position: { x: number; y: number }) {
    this.scene.events.emit(
      GameEvents.SHOW_DIALOGUE_REQUEST,
      lines,
      undefined,
      position,
    );
  }

  private flip(entry: SwitchEntry) {
    if (this.solved || entry.busy) return;
    // Without a challenge, the switch only powers the terminal on, and the
    // token spend shows over it, where the player is.
    if (!this.variant) {
      entry.sprite.play(this.ensureAnim(entry.sheet));
      this.open({ x: entry.sprite.x, y: spriteTop(entry.sprite) });
      return;
    }
    if (!entry.correct) {
      this.recordAttempt(false, [entry.name]);
      this.revertSwitch(entry);
      return;
    }

    entry.on = true;
    entry.sprite.play(this.ensureAnim(entry.sheet));
    // With more right switches still off, this flip is not a try yet. A try
    // ends with an error or with the last right switch, so a floor solved
    // without errors still counts one attempt.
    if (this.switches.some((other) => other.correct && !other.on)) {
      this.markStarted();
      AudioManager.playSfx("sfx.puzzle.success");
      return;
    }
    this.recordAttempt(true, this.switchesOn());
    this.powerOn();
  }

  /** Names of the right switches already on. */
  private switchesOn(): string[] {
    return this.switches.filter((entry) => entry.on).map((entry) => entry.name);
  }

  /** Whether the drawn variant answers this switch color or mark. */
  private isAnswer(value: string): boolean {
    return this.variant ? variantAnswers(this.variant).includes(value) : false;
  }

  /**
   * Counts a try at the puzzle. A wrong one shakes the screen, plays the
   * error sound and counts an error for the floor. `choices` are the Tiled
   * names of what the player picked: switches, a charger or a chip.
   */
  private recordAttempt(correct: boolean, choices: readonly string[]) {
    this.attempts += 1;
    this.markStarted();
    analytics.attempt(this.progressionWhere, {
      attempt: this.attempts,
      is_correct: correct,
      choice_ids: choices,
    });
    if (correct) return;

    this.errors += 1;
    this.hooks.shake();
    AudioManager.playSfx("sfx.puzzle.failure");
    this.hooks.recordFloorError(this.floorIndex);
  }

  /** A wrong switch turns red, holds, then turns back off. */
  private revertSwitch(entry: SwitchEntry) {
    entry.busy = true;
    const anim = this.ensureAnim(entry.sheet);
    entry.sprite.play(anim);

    entry.sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
      this.scene.time.delayedCall(WRONG_SWITCH_HOLD_MS, () => {
        entry.sprite.playReverse(anim);
        entry.sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
          entry.busy = false;
        });
      });
    });
  }

  /**
   * Seats the kiosk on the charger and lights the charger up. Docked, the
   * kiosk no longer answers to the grab.
   */
  private dock(kiosk: DraggableItem, charger: ChargerEntry) {
    kiosk.disableInteractive();
    this.showArrows(false);
    this.standOn(kiosk, charger.x, charger.y, charger.base.scaleX);
    const body = kiosk.body as Phaser.Physics.Arcade.Body | null;
    if (body) {
      body.setAllowGravity(false);
      body.setVelocity(0, 0);
      body.checkCollision.none = true;
      body.updateFromGameObject();
    }
    charger.base.setTexture(CHARGER_ON);
    this.dockedTo = charger.name;
  }

  private powerOn() {
    this.solved = true;
    // Scoring the floor plays the score or the star sound.
    this.hooks.completeFloor(this.floorIndex);
    analytics.complete(this.progressionWhere, {
      attempt_count: this.attempts,
      error_count: this.errors,
      ...(this.startedAt !== null && {
        duration_ms: Date.now() - this.startedAt,
      }),
    });
    this.collectInfo(this.mission?.poweredInfo);
    this.turnTerminalOn();
  }

  /**
   * On a floor without a challenge, switch or boss, the terminal turns on
   * once the mission starts.
   */
  private openIfStarted() {
    if (this.variant || this.solved || !this.isStarted()) return;
    this.open();
  }

  /**
   * Turns the terminal of a floor without a challenge on. Nothing is scored:
   * the floor's points come from the repair. `spendAt` is where the token
   * spend shows, over the terminal by default.
   */
  private open(spendAt?: { x: number; y: number }) {
    this.solved = true;
    this.collectInfo(this.mission?.poweredInfo);
    this.turnTerminalOn(spendAt);
  }

  /**
   * The floor's boss is beaten: its terminal turns on, and Sof-IA pays the
   * floor's tokens over it.
   */
  powerOnAfterBoss() {
    if (this.solved || !this.content.boss) return;
    this.open();
  }

  /**
   * Lights up the charger under a fixed terminal, plays the kiosk's power-on
   * animation, then unlocks its repair.
   */
  private turnTerminalOn(spendAt?: { x: number; y: number }) {
    const terminal = this.terminal;
    if (!terminal) return;
    this.spendTokenCost(terminal, spendAt);
    const slot = this.slot;
    slot?.base.setTexture(slot.socket ? CHARGER_CHIP_ON : CHARGER_ON);
    const unlock = () =>
      this.placeholders.unlockByInstanceId(terminal.instanceId);

    const sprite = this.terminalSprite();
    if (sprite?.texture.key === TERMINAL_ON_SHEET) {
      sprite.play(this.ensureAnim(TERMINAL_ON_SHEET));
      sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, unlock);
    } else {
      unlock();
    }
  }

  /**
   * Test only: Tiled name of the right switch, charger or chip. With more
   * than one right switch, the first one still off. Null on a floor without
   * a challenge.
   */
  answerForDev(): string | null {
    const right =
      this.switches.find((entry) => entry.correct && !entry.on)?.name ??
      this.chargers.find((entry) => entry.correct)?.name ??
      this.chips.find((entry) => entry.correct)?.item.itemId;
    return right ?? null;
  }

  /**
   * Test only: solves the challenge on the first try, the way a player
   * would. Every right switch turns on, the kiosk docks on the right charger
   * and the right chip seats. Its mission must already have started, so the info keys reach
   * it, and the player must not be holding the kiosk or a chip.
   */
  solveForDev() {
    if (this.solved) return;
    if (!this.variant) {
      const power = this.switches[0];
      if (power) this.flip(power);
      else this.openIfStarted();
      return;
    }
    const charger = this.chargers.find((entry) => entry.correct);
    const chip = this.chips.find((entry) => entry.correct);
    const kiosk = this.kiosk;
    const slot = this.slot;
    for (const entry of this.switches) {
      if (!entry.correct || entry.on) continue;
      entry.on = true;
      entry.sprite.play(this.ensureAnim(entry.sheet));
    }
    if (kiosk && charger) {
      this.dock(kiosk, charger);
      if (this.terminal) this.terminal.area.centerX = kiosk.x;
    } else if (slot && chip) {
      this.seat(chip.item, chipSlot(slot.x, slot.y, slot.scale));
    }
    const docked = charger?.name ?? chip?.item.itemId;
    this.recordAttempt(true, docked ? [docked] : this.switchesOn());
    this.powerOn();
  }

  /**
   * Test shortcut: the floor as if played without errors. Its mission must
   * already have started, so the info keys reach it.
   */
  skipForDev() {
    if (this.isRepaired()) return;
    this.solveForDev();
    this.completeRepair(0);
  }

  /** Whether this puzzle owns the placeholder with this Tiled name. */
  ownsTerminal(instanceId: string): boolean {
    return this.terminal?.instanceId === instanceId;
  }

  /**
   * The repair of the terminal is done. The kiosk stays on the map with the
   * solved animation looping, unlike other placeholders, which disappear.
   */
  completeRepair(wrongValidations: number) {
    const terminal = this.terminal;
    if (!terminal || terminal.isFilled) return;
    terminal.isFilled = true;

    const sprite = this.terminalSprite();
    if (sprite && this.scene.textures.exists(TERMINAL_SOLVED_SHEET)) {
      sprite.play(this.ensureAnim(TERMINAL_SOLVED_SHEET, -1));
    }

    this.hooks.completeRepair(this.floorIndex, wrongValidations);
    this.collectInfo(this.mission?.repairedInfo);
  }

  private collectInfo(infoKey: string | undefined) {
    if (!this.mission || !infoKey) return;
    this.scene.events.emit(GameEvents.INFO_COLLECTED, {
      missionId: this.mission.missionId,
      infoKey,
    });
  }

  /**
   * Sof-IA pays the floor's token cost as its terminal turns on. The spend
   * shows at `spendAt`, or over the terminal.
   */
  private spendTokenCost(
    terminal: PlaceholderInstance,
    spendAt?: { x: number; y: number },
  ) {
    const cost = this.content.tokenCost;
    if (cost === undefined) return;
    const sprite = this.terminalSprite();
    const at =
      spendAt ??
      (sprite
        ? { x: sprite.x, y: spriteTop(sprite) }
        : { x: terminal.area.centerX, y: terminal.area.top });
    this.hooks.spendAiTokens(cost, at, this.floor);
  }

  private terminalSprite(): Phaser.GameObjects.Sprite | null {
    const sprite = this.terminal?.hintSprite;
    return sprite instanceof Phaser.GameObjects.Sprite ? sprite : null;
  }

  destroy() {
    this.scene.events.off(
      GameEvents.MISSION_STATUS_CHANGED,
      this.openIfStarted,
      this,
    );
    this.scene.events.off("item-grabbed", this.onGrab, this);
    for (const { sprite } of this.switches) {
      sprite.destroy();
    }
    for (const { base, mark, arrow } of this.chargers) {
      base.destroy();
      mark.destroy();
      arrow?.destroy();
    }
    for (const { item } of this.chips) item.destroy();
    this.slot?.base.destroy();
    this.switches = [];
    this.chargers = [];
    this.chips = [];
    this.slot = null;
    this.terminal = null;
    this.kiosk = null;
  }
}
