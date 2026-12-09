// ============================================================
//  WEIGHT BUTTON CONFIG
//  The defaults of a WeightButton and its Door from Tiled and how
//  both are drawn, until they have their own art.
// ============================================================

import type { SfxKey } from "../audio/types";

export const WEIGHT_BUTTON = {
  /** Tiled class of the button, a point on the floor's surface. */
  TYPE: "WeightButton",
  /** Tiled class of the door, a rectangle the wall fills. */
  DOOR_TYPE: "Door",

  /** Values for the Tiled properties a button leaves out. */
  DEFAULTS: {
    /** Weight Marli must carry onto the button to open its door. */
    requiredWeight: 3,
  },

  /**
   * Gap in world px under which Marli's feet count as on the plate's top.
   * Arcade's separation leaves her exactly on it, so this only absorbs
   * rounding.
   */
  STAND_TOLERANCE: 2,

  /**
   * The stand-in button, in map px: a base on the floor and a plate on it.
   * The plate sinks a share of `PRESS_DEPTH` for each unit of weight up to
   * `requiredWeight`, and turns `PRESSED_COLOR` when fully down. Marli
   * stands on the plate's top, so its height when fully down must stay
   * above `STAND_TOLERANCE`, or walking along the floor would press it.
   */
  LOOK: {
    WIDTH: 16,
    BASE_HEIGHT: 2,
    BASE_COLOR: 0x4a4f58,
    PLATE_WIDTH: 12,
    PLATE_HEIGHT: 4,
    PRESS_DEPTH: 3,
    PLATE_COLOR: 0xd9a441,
    PRESSED_COLOR: 0x5ccf6a,
  },

  /** The stand-in door: Phaser's built-in white texture, tinted. */
  DOOR_LOOK: {
    TEXTURE: "__WHITE",
    COLOR: 0x6b7280,
    ALPHA: 1,
  },

  /** The door shrinks up into its top edge over this many ms. */
  OPEN_MS: 600,
  OPEN_SOUND: "sfx.puzzle.success" satisfies SfxKey,
  OPEN_SOUND_VOLUME: 0.5,

  /** Under Marli and over the tile layers, like the floor objects. */
  DEPTH: 9,
} as const;
