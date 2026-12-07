import type * as Phaser from "phaser";

import { EventBus } from "../../shared/events/event-bus";
import type { BackpackState } from "../../shared/events/game-events";
import { useGameUIStore } from "../../ui/state/game-ui-store";
import { LayoutConfig } from "../constants/LayoutConfig";
import type { ContextBlockData } from "../data/ContextBlockContent";
import {
  BACKPACK_LOAD,
  PLAYER_ASSETS,
  PLAYER_PHYSICS,
} from "../objects/PlayerConfig";
import { ContextBackpack, dropSpot } from "./contextBackpack";
import type { PlacedContextBlock } from "./contextBlockSpots";
import { type HintTarget, hintKeyRise } from "./HintKeySystem";

/** Provisional art: a folder of 14x12 texels, drawn once per game. */
const TEXTURE_KEY = "context_block";
const TEXTURE_WIDTH = 14;
const TEXTURE_HEIGHT = 12;
const BLOCK_COLOR = 0x7ee8f0;
const BLOCK_COLOR_CSS = "#7ee8f0";
const BLOCK_DARK = 0x10333a;
const BLOCK_MARK = 0xf2c14e;
const BLOCK_DEPTH = 10;

/**
 * Reach of E on a block, from Marli's feet, like the collectibles. The E key
 * and the block's label show within it too.
 */
const PICKUP_RANGE = 130;
const LABEL_DEPTH = LayoutConfig.UI.DEPTHS.TUTORIAL;
/**
 * Marli standing, in world px. The label clears it, and a fixed height keeps
 * the label still while her jump frames change her size.
 */
const MARLI_HEIGHT =
  PLAYER_ASSETS.IDLE_SPRITESHEET.frameHeight * PLAYER_PHYSICS.SCALE;
const LABEL_GAP = 24;
const LABEL_PADDING_X = 16;
const LABEL_PADDING_Y = 10;
const LABEL_LINE_GAP = 4;

/** A dropped block falls from Marli's back to her feet, in px and ms. */
const DROP_HEIGHT = 80;
const DROP_MS = 220;
/** Room left between two blocks on the floor, in world px. */
const DROP_GAP = 12;

interface PlacedBlock {
  data: ContextBlockData;
  sprite: Phaser.GameObjects.Image;
  /** The floor it rests on. The sprite is above it while it falls. */
  restY: number;
  /** Its spot on the map, in world px, where a laser hit puts it back. */
  homeX: number;
  homeY: number;
}

/** The map's tile layers a dropped block checks. */
export interface DropTerrain {
  /** Solid on every side: a block cannot stand in them. */
  walls: readonly Phaser.Tilemaps.TilemapLayer[];
  /** What a block can rest on, one-way platforms included. */
  floors: readonly Phaser.Tilemaps.TilemapLayer[];
}

function hasTile(
  layers: readonly Phaser.Tilemaps.TilemapLayer[],
  x: number,
  y: number,
): boolean {
  return layers.some((layer) => layer.getTileAtWorldXY(x, y) !== null);
}

/**
 * The context blocks of a level and Marli's backpack. E next to a block
 * collects it, and the open backpack drops one at her feet. The state lives
 * as long as the scene, so it holds across floors and starts over with the
 * level.
 */
export class ContextBlockSystem {
  private readonly scene: Phaser.Scene;
  private readonly terrain: DropTerrain;
  private readonly onWeightChanged: (weight: number) => void;
  private readonly backpack = new ContextBackpack();
  private readonly placed: PlacedBlock[];
  private label: Phaser.GameObjects.Container | null = null;
  private labelBlock: PlacedBlock | null = null;

  constructor(
    scene: Phaser.Scene,
    blocks: readonly PlacedContextBlock[],
    mapScale: number,
    terrain: DropTerrain,
    onWeightChanged: (weight: number) => void,
  ) {
    this.scene = scene;
    this.terrain = terrain;
    this.onWeightChanged = onWeightChanged;
    ContextBlockSystem.ensureTexture(scene);
    this.placed = blocks.map(({ data, x, y }) => ({
      data,
      sprite: scene.add
        .image(x, y, TEXTURE_KEY)
        .setOrigin(0.5, 1)
        .setScale(mapScale)
        .setDepth(BLOCK_DEPTH),
      restY: y,
      homeX: x,
      homeY: y,
    }));
    this.sync();
  }

  private static ensureTexture(scene: Phaser.Scene) {
    if (scene.textures.exists(TEXTURE_KEY)) return;
    const g = scene.add.graphics();
    g.fillStyle(BLOCK_COLOR, 1);
    g.fillRect(0, 0, 6, 2);
    g.fillRect(0, 2, TEXTURE_WIDTH, TEXTURE_HEIGHT - 2);
    g.fillStyle(BLOCK_DARK, 1);
    g.fillRect(1, 3, TEXTURE_WIDTH - 2, TEXTURE_HEIGHT - 4);
    g.fillStyle(BLOCK_COLOR, 1);
    g.fillRect(3, 5, 7, 1);
    g.fillRect(3, 7, 5, 1);
    g.fillStyle(BLOCK_MARK, 1);
    g.fillRect(10, 8, 2, 2);
    g.generateTexture(TEXTURE_KEY, TEXTURE_WIDTH, TEXTURE_HEIGHT);
    g.destroy();
  }

  get weight(): number {
    return this.backpack.weight;
  }

  /** Whether a block lies within reach of E. */
  isInReach(x: number, footY: number): boolean {
    return this.nearestOnGround(x, footY, PICKUP_RANGE) !== null;
  }

  /** E next to a block. Returns whether a block was collected. */
  collectNearby(x: number, footY: number): boolean {
    const nearest = this.nearestOnGround(x, footY, PICKUP_RANGE);
    if (!nearest) return false;
    nearest.sprite.setVisible(false);
    this.backpack.add(nearest.data);
    this.sync();
    return true;
  }

  /**
   * Drops a carried block at Marli's feet, where E collects it again. A
   * block already there moves it aside, so every block stays in sight.
   */
  drop(blockId: string, x: number, footY: number, facing: -1 | 1) {
    const data = this.backpack.remove(blockId);
    const block = this.placed.find((p) => p.data === data);
    if (!block) return;
    const width = block.sprite.displayWidth;
    const spacing = width + DROP_GAP;
    const spotX = dropSpot(
      x,
      facing,
      spacing,
      (spot) =>
        this.placed.some(
          (other) =>
            other !== block &&
            other.sprite.visible &&
            Math.abs(other.restY - footY) < spacing / 2 &&
            Math.abs(other.sprite.x - spot) < spacing,
        ),
      (spot) => this.canRest(spot, footY, width),
    );
    block.restY = footY;
    block.sprite.setPosition(spotX, footY - DROP_HEIGHT).setVisible(true);
    this.scene.tweens.add({
      targets: block.sprite,
      y: footY,
      duration: DROP_MS,
      ease: "Quad.easeIn",
    });
    this.sync();
  }

  /**
   * Puts every carried block back on its spot on the map, as after a laser
   * hit. Blocks on the ground stay where they are.
   */
  returnCarried() {
    for (const data of [...this.backpack.blocks]) {
      this.backpack.remove(data.id);
      const block = this.placed.find((p) => p.data === data);
      if (!block) continue;
      this.scene.tweens.killTweensOf(block.sprite);
      block.restY = block.homeY;
      block.sprite.setPosition(block.homeX, block.homeY).setVisible(true);
    }
    this.sync();
  }

  /**
   * A repaired floor uses up its blocks. The backpack empties, and the
   * floor's blocks left on the ground vanish. A block that goes this way
   * never comes back.
   */
  discard(floorBlockIds: readonly string[]) {
    this.backpack.clear();
    for (const { data, sprite } of this.placed) {
      if (!floorBlockIds.includes(data.id)) continue;
      this.scene.tweens.killTweensOf(sprite);
      sprite.setVisible(false);
    }
    this.sync();
  }

  /** Whether a block fits at `x`: no wall in its way and floor under it. */
  private canRest(x: number, footY: number, width: number): boolean {
    // Just inside its edges, so the tile next to it does not count.
    const half = width / 2 - 1;
    return [x - half, x, x + half].every(
      (edgeX) =>
        !hasTile(this.terrain.walls, edgeX, footY - 1) &&
        hasTile(this.terrain.floors, edgeX, footY + 1),
    );
  }

  /** Per frame: the label of the nearest block. */
  update(x: number, footY: number, busy: boolean) {
    this.updateLabel(
      busy ? null : this.nearestOnGround(x, footY, PICKUP_RANGE),
    );
  }

  hintTargets(): HintTarget[] {
    return this.placed.map(({ sprite }) => ({
      get x() {
        return sprite.x;
      },
      get y() {
        return sprite.y;
      },
      get interactionY() {
        return sprite.y;
      },
      get displayHeight() {
        return sprite.displayHeight;
      },
      get hintY() {
        return sprite.y - sprite.displayHeight;
      },
      get active() {
        return sprite.visible;
      },
      interactionDistance: PICKUP_RANGE,
      takesPriority: true,
    }));
  }

  /** What the HUD and the backpack panel show. */
  state(): BackpackState {
    return {
      blocks: this.backpack.blocks.map((block) => ({
        id: block.id,
        title: block.title,
        date: block.date,
        theme: block.theme,
        weight: block.weight,
        snippets: block.snippets.map((snippet) => ({ ...snippet })),
        ...(block.source !== undefined && { source: block.source }),
      })),
      weight: this.backpack.weight,
      capacity: BACKPACK_LOAD.CAPACITY,
    };
  }

  destroy() {
    this.label?.destroy();
    this.label = null;
    this.labelBlock = null;
  }

  private nearestOnGround(
    x: number,
    footY: number,
    range: number,
  ): PlacedBlock | null {
    let nearest: PlacedBlock | null = null;
    let nearestDist = range;
    for (const block of this.placed) {
      if (!block.sprite.visible) continue;
      const dist = Math.hypot(block.sprite.x - x, block.sprite.y - footY);
      if (dist < nearestDist) {
        nearest = block;
        nearestDist = dist;
      }
    }
    return nearest;
  }

  /**
   * Shows the label of `block` above it, or hides it. Made on first use,
   * after the scene lit its objects, so the darkness does not dim it. It
   * rests on the ground of the block, above both the E key and Marli.
   */
  private updateLabel(block: PlacedBlock | null) {
    if (block !== this.labelBlock) {
      this.label?.destroy();
      this.label = block ? this.createLabel(block.data) : null;
      this.labelBlock = block;
    }
    if (block && this.label) {
      const { sprite } = block;
      const rise = Math.max(
        sprite.displayHeight + hintKeyRise(this.scene),
        MARLI_HEIGHT,
      );
      this.label.setPosition(sprite.x, sprite.y - rise - LABEL_GAP);
    }
  }

  private createLabel(data: ContextBlockData): Phaser.GameObjects.Container {
    const style = {
      fontFamily: LayoutConfig.FONTS.BODY,
      fontSize: `${LayoutConfig.FONTS.SIZES.BODY}px`,
    };
    const title = this.scene.add
      .text(0, 0, data.title, {
        ...style,
        fontStyle: LayoutConfig.FONTS.STYLES.BOLD,
        color: BLOCK_COLOR_CSS,
      })
      .setOrigin(0.5, 0);
    const details = this.scene.add
      .text(0, 0, `${data.date} · ${data.theme}`, {
        ...style,
        color: LayoutConfig.COLORS.WHITE,
      })
      .setOrigin(0.5, 0);
    const width = Math.max(title.width, details.width) + LABEL_PADDING_X * 2;
    const height =
      title.height + LABEL_LINE_GAP + details.height + LABEL_PADDING_Y * 2;

    // The container's origin is the label's bottom center, above the block.
    const top = -height;
    const bg = this.scene.add
      .rectangle(0, top, width, height, LayoutConfig.COLORS.STANDARD_BG, 0.92)
      .setOrigin(0.5, 0)
      .setStrokeStyle(2, BLOCK_COLOR, 0.9);
    title.setY(top + LABEL_PADDING_Y);
    details.setY(title.y + title.height + LABEL_LINE_GAP);
    return this.scene.add
      .container(0, 0, [bg, title, details])
      .setDepth(LABEL_DEPTH);
  }

  /**
   * The HUD reads the store, and the EventBus event mirrors it. The player
   * follows the weight.
   */
  private sync() {
    const state = this.state();
    useGameUIStore.getState().setBackpack(state);
    EventBus.emit("backpack:changed", state);
    this.onWeightChanged(state.weight);
  }
}
