import * as Phaser from "phaser";

import { AudioManager } from "../audio";
import { GameEvents } from "../constants/GameEvents";
import { LayoutConfig } from "../constants/LayoutConfig";
import type { FloorContent, FloorVariant } from "../data/FloorContent";
import type { FloorMission } from "../data/MissionRegistry";
import type { CarryableItem } from "../objects/interactives/CarryableItem";
import { DraggableItem } from "../objects/interactives/DraggableItem";
import { GameEventType } from "../types/AnalyticsTypes";
import { TiledUtils } from "../utils/TiledUtils";
import {
  chargerMarkTexture,
  type LabelKind,
  labelKind,
  labelLines,
  nearestWithin,
  pickVariant,
  switchColor,
  switchSheet,
} from "./floorPuzzle";
import type { HintTarget } from "./HintKeySystem";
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
// How close to a charger the kiosk must be let go to dock on it. Same snap
// distance as the PlaceholderSystem.
const DOCK_RANGE = 150;
// Where a docked kiosk stands, in pixels of the charger art: the cradle sits
// 2px left of the center, and its floor 10px above the bottom.
const DOCK_OFFSET_X = -2;
const DOCK_LIFT = 10;

function spriteTop(sprite: Phaser.GameObjects.Sprite): number {
  return sprite.y - sprite.displayHeight * sprite.originY;
}

function spriteBottom(sprite: Phaser.GameObjects.Sprite): number {
  return spriteTop(sprite) + sprite.displayHeight;
}

/** What the puzzle needs from the scene that owns it. */
export interface FloorPuzzleHooks {
  recordFloorError(floorIndex: number): void;
  completeFloor(floorIndex: number): void;
  completeRepair(floorIndex: number, wrongValidations: number): void;
  shake(): void;
  track(
    type:
      | GameEventType.CLUE_OPENED
      | GameEventType.FLOOR_PUZZLE_ATTEMPTED
      | GameEventType.FLOOR_PUZZLE_COMPLETED,
    properties: Record<string, string | number | boolean>,
  ): void;
}

interface LabelEntry {
  instanceId: string;
  kind: LabelKind;
  sprite: Phaser.GameObjects.Sprite;
}

interface SwitchEntry {
  sprite: Phaser.GameObjects.Sprite;
  sheet: string;
  correct: boolean;
  busy: boolean;
}

interface ChargerEntry {
  /** Where the charger stands: the bottom center of its art. */
  x: number;
  y: number;
  base: Phaser.GameObjects.Image;
  mark: Phaser.GameObjects.Image;
  correct: boolean;
}

/**
 * A floor whose repair terminal starts off. The label holds the clues, and
 * only the right switch powers the terminal on. A pushable terminal powers
 * on when the player docks it on the right charger instead. A second label,
 * hidden until then, holds the clues of the repair. The right switch color
 * or charger mark is drawn once per level load from the variants of the
 * floor's JSON.
 */
export class FloorPuzzleSystem {
  private scene: Phaser.Scene;
  private placeholders: PlaceholderSystem;
  private content: FloorContent;
  private mission: FloorMission | undefined;
  private hooks: FloorPuzzleHooks;
  private readonly floorIndex: number;
  private readonly variant: FloorVariant;
  private labels: LabelEntry[] = [];
  private switches: SwitchEntry[] = [];
  private chargers: ChargerEntry[] = [];
  private terminal: PlaceholderInstance | null = null;
  /** The terminal's sprite when the map makes it pushable. */
  private kiosk: DraggableItem | null = null;
  private solved = false;
  private attempts = 0;
  private errors = 0;
  private cluesOpened = 0;

  constructor(
    scene: Phaser.Scene,
    placeholders: PlaceholderSystem,
    content: FloorContent,
    mission: FloorMission | undefined,
    hooks: FloorPuzzleHooks,
  ) {
    this.scene = scene;
    this.placeholders = placeholders;
    this.content = content;
    this.mission = mission;
    this.hooks = hooks;
    this.floorIndex = content.floor - 1;
    this.variant = pickVariant(content.variants);
  }

  /**
   * Spawns the labels, switches and chargers tied to the floor's terminal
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

    for (const obj of this.objectsFor(objectLayers, "Label")) {
      this.registerLabel(obj, mapScale);
    }
    for (const obj of this.objectsFor(objectLayers, "Switch")) {
      this.registerSwitch(obj, mapScale);
    }
    for (const obj of this.objectsFor(objectLayers, "Charger")) {
      this.registerCharger(obj, mapScale);
    }

    const sprite = this.terminal.hintSprite;
    this.kiosk = sprite instanceof DraggableItem ? sprite : null;
    this.reportMapGaps();

    // Locked but still drawn: the first frame of the sheet is the off kiosk.
    this.terminal.isLocked = true;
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
    const targets = [...this.switches, ...this.chargers];
    if (!targets.some((target) => target.correct)) {
      console.error(
        `${where} no Switch or Charger answers "${this.variant.answer}"`,
      );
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

  private registerLabel(
    obj: Phaser.Types.Tilemaps.TiledObject,
    mapScale: number,
  ) {
    const texture = TiledUtils.getProperty(obj, "texture") as
      | string
      | undefined;
    const rawScale = TiledUtils.getProperty(obj, "scale");
    const kind = labelKind(TiledUtils.getProperty(obj, "clues"));
    if (kind === "repair" && !this.content.repairClues) {
      console.warn(
        `[FloorPuzzleSystem] Label "${obj.name}" has no repairClues in the floor JSON`,
      );
      return;
    }
    const scaled = TiledUtils.scaleCoords(obj, mapScale);

    // The repair label shows up when the terminal powers on.
    const sprite = this.scene.add
      .sprite(scaled.x, scaled.y, texture ?? "exclamation")
      .setScale(rawScale !== undefined ? Number(rawScale) : mapScale)
      .setDepth(9)
      .setVisible(this.labelActive(kind));

    this.labels.push({ instanceId: obj.name, kind, sprite });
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
    const correct = color === this.variant.answer;
    const sheet = switchSheet(color, correct);
    this.ensureAnim(sheet);

    // Origin at the base, so the Tiled point is where the switch stands.
    const sprite = this.scene.add
      .sprite(scaled.x, scaled.y, sheet, 0)
      .setOrigin(0.5, 1)
      .setScale(rawScale !== undefined ? Number(rawScale) : mapScale)
      .setDepth(10);

    this.switches.push({ sprite, sheet, correct, busy: false });
  }

  private registerCharger(
    obj: Phaser.Types.Tilemaps.TiledObject,
    mapScale: number,
  ) {
    const mark = TiledUtils.getProperty(obj, "mark");
    if (typeof mark !== "string" || mark === "") {
      console.warn(`[FloorPuzzleSystem] Charger "${obj.name}" has no mark`);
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

    this.chargers.push({
      x,
      y,
      base,
      mark: markLayer,
      correct: mark === this.variant.answer,
    });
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
    const isActive = (kind: LabelKind) => this.labelActive(kind);
    const labelTargets = this.labels.map(({ kind, sprite }) => ({
      get x() {
        return sprite.x;
      },
      get y() {
        return sprite.y;
      },
      get interactionY() {
        return spriteBottom(sprite);
      },
      get displayHeight() {
        return sprite.displayHeight;
      },
      get hintY() {
        return spriteTop(sprite);
      },
      get active() {
        return isActive(kind);
      },
      interactionDistance: INTERACTION_RANGE,
    }));

    const isSolved = () => this.solved;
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
        return !isSolved() && !entry.busy;
      },
      interactionDistance: INTERACTION_RANGE,
    }));

    // The terminal gets no hint while off. Once on, the repair hint takes
    // over. A pushable terminal gets the grab hint of every draggable.
    return [...labelTargets, ...switchTargets];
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
    }[] = this.labels
      .filter((label) => this.labelActive(label.kind))
      .map((label) => ({
        x: label.sprite.x,
        y: spriteBottom(label.sprite),
        range: INTERACTION_RANGE,
        run: () => this.openClues(label),
      }));

    if (!this.solved) {
      for (const entry of this.switches) {
        if (entry.busy) continue;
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
    if (terminal?.isLocked && !this.kiosk && offLines) {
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
  handleDrop(item: DraggableItem | CarryableItem): boolean {
    const kiosk = this.kiosk;
    if (!kiosk || item !== kiosk) return false;
    if (this.solved) return true;

    const charger = nearestWithin(kiosk.x, kiosk.y, this.chargers, DOCK_RANGE);
    if (charger) {
      this.recordAttempt(charger.correct);
      if (charger.correct) {
        this.dock(kiosk, charger);
        this.powerOn();
      }
    }

    // The repair opens from the terminal's area, so it follows the kiosk.
    if (this.terminal) this.terminal.area.centerX = kiosk.x;
    return true;
  }

  /** The repair label only answers once the terminal is on. */
  private labelActive(kind: LabelKind): boolean {
    return kind === "floor" || this.solved;
  }

  private openClues(label: LabelEntry) {
    const lines = labelLines(
      label.kind,
      { solved: this.solved, repaired: this.terminal?.isFilled === true },
      this.content,
      this.variant,
    );
    if (!lines) return;
    this.cluesOpened += 1;
    this.say(lines, { x: label.sprite.x, y: label.sprite.y });
    this.hooks.track(GameEventType.CLUE_OPENED, {
      floor: this.content.floor,
      clue_id: label.instanceId,
      times_opened: this.cluesOpened,
    });
  }

  private say(lines: string[], position: { x: number; y: number }) {
    this.scene.events.emit(
      GameEvents.SHOW_DIALOGUE_REQUEST,
      lines,
      undefined,
      position,
    );
  }

  private flip(entry: SwitchEntry) {
    if (this.solved || entry.busy) return;
    this.recordAttempt(entry.correct);

    if (entry.correct) {
      entry.sprite.play(this.ensureAnim(entry.sheet));
      this.powerOn();
    } else {
      this.revertSwitch(entry);
    }
  }

  /**
   * Counts a try at the puzzle. A wrong one shakes the screen, plays the
   * error sound and counts an error for the floor.
   */
  private recordAttempt(correct: boolean) {
    this.attempts += 1;
    this.hooks.track(GameEventType.FLOOR_PUZZLE_ATTEMPTED, {
      floor: this.content.floor,
      attempt: this.attempts,
      correct,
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
    const scale = charger.base.scaleX;
    kiosk.setPosition(
      charger.x + DOCK_OFFSET_X * scale,
      charger.y - DOCK_LIFT * scale,
    );
    const body = kiosk.body as Phaser.Physics.Arcade.Body | null;
    if (body) {
      body.setAllowGravity(false);
      body.setVelocity(0, 0);
      body.checkCollision.none = true;
      body.updateFromGameObject();
    }
    charger.base.setTexture(CHARGER_ON);
  }

  private powerOn() {
    this.solved = true;
    for (const label of this.labels) label.sprite.setVisible(true);
    AudioManager.playSfx("sfx.puzzle.success");

    this.hooks.completeFloor(this.floorIndex);
    this.hooks.track(GameEventType.FLOOR_PUZZLE_COMPLETED, {
      floor: this.content.floor,
      attempts: this.attempts,
      errors: this.errors,
    });
    this.collectInfo(this.mission?.poweredInfo);

    const terminal = this.terminal;
    if (!terminal) return;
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

  private terminalSprite(): Phaser.GameObjects.Sprite | null {
    const sprite = this.terminal?.hintSprite;
    return sprite instanceof Phaser.GameObjects.Sprite ? sprite : null;
  }

  destroy() {
    for (const { sprite } of [...this.labels, ...this.switches]) {
      sprite.destroy();
    }
    for (const { base, mark } of this.chargers) {
      base.destroy();
      mark.destroy();
    }
    this.labels = [];
    this.switches = [];
    this.chargers = [];
    this.terminal = null;
    this.kiosk = null;
  }
}
