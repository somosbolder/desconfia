import * as Phaser from "phaser";

import { AudioManager } from "../audio";
import { GameEvents } from "../constants/GameEvents";
import { LayoutConfig } from "../constants/LayoutConfig";
import type { FloorContent, FloorVariant } from "../data/FloorContent";
import type { FloorMission } from "../data/MissionRegistry";
import { GameEventType } from "../types/AnalyticsTypes";
import { TiledUtils } from "../utils/TiledUtils";
import {
  type LabelKind,
  labelKind,
  labelLines,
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

/**
 * A floor whose repair terminal starts off. The label holds the clues, and
 * only the right switch powers the terminal on. A second label, hidden until
 * then, holds the clues of the repair. The right color is drawn once per
 * level load from the variants of the floor's JSON.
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
  private terminal: PlaceholderInstance | null = null;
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
   * Spawns the labels and switches tied to the floor's terminal and turns
   * the terminal off. Returns false when the map has no such terminal, and
   * the floor then plays without the puzzle.
   *
   * The art is drawn at tile density, so without a Tiled `scale` it scales
   * like the map.
   */
  register(
    labelLayer: Phaser.Tilemaps.ObjectLayer | undefined,
    switchLayer: Phaser.Tilemaps.ObjectLayer | undefined,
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

    for (const obj of this.objectsFor(labelLayer, "Label")) {
      this.registerLabel(obj, mapScale);
    }
    for (const obj of this.objectsFor(switchLayer, "Switch")) {
      this.registerSwitch(obj, mapScale);
    }

    // Locked but still drawn: the first frame of the sheet is the off kiosk.
    this.terminal.isLocked = true;
    return true;
  }

  private objectsFor(
    layer: Phaser.Tilemaps.ObjectLayer | undefined,
    type: string,
  ): Phaser.Types.Tilemaps.TiledObject[] {
    return (layer?.objects ?? []).filter(
      (obj) =>
        obj.type === type &&
        TiledUtils.getProperty(obj, "placeholder_id") === this.content.terminal,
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

    // The terminal gets no hint while off. Once on, the repair hint takes over.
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

    const terminal = this.terminal;
    if (terminal?.isLocked) {
      const point = this.placeholders.getInteractionPoint(terminal);
      candidates.push({
        x: point.x,
        y: point.y,
        range: getInteractionConfig(terminal.type).range,
        run: () => this.say(this.content.poweredOffLines, point),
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
    this.attempts += 1;
    this.hooks.track(GameEventType.FLOOR_PUZZLE_ATTEMPTED, {
      floor: this.content.floor,
      attempt: this.attempts,
      correct: entry.correct,
    });

    if (entry.correct) {
      this.powerOn(entry);
    } else {
      this.reject(entry);
    }
  }

  private reject(entry: SwitchEntry) {
    this.errors += 1;
    entry.busy = true;

    const anim = this.ensureAnim(entry.sheet);
    entry.sprite.play(anim);
    this.hooks.shake();
    AudioManager.playSfx("sfx.puzzle.failure");
    this.hooks.recordFloorError(this.floorIndex);

    entry.sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
      this.scene.time.delayedCall(WRONG_SWITCH_HOLD_MS, () => {
        entry.sprite.playReverse(anim);
        entry.sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
          entry.busy = false;
        });
      });
    });
  }

  private powerOn(entry: SwitchEntry) {
    this.solved = true;
    entry.sprite.play(this.ensureAnim(entry.sheet));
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
    this.labels = [];
    this.switches = [];
    this.terminal = null;
  }
}
