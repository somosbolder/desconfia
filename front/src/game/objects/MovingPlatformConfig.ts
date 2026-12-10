// ============================================================
//  MOVING PLATFORM CONFIG
//  The defaults of a MovingPlatform from Tiled and how it is drawn.
// ============================================================

export const MOVING_PLATFORM = {
  /** Tiled class of the object. */
  TYPE: "MovingPlatform",

  /**
   * Values for the Tiled properties a platform leaves out. Distances and
   * speed are in map px, as in Tiled. A `oneWay` platform collides only on
   * its top.
   */
  DEFAULTS: {
    distanceX: 0,
    distanceY: 0,
    speed: 40,
    pauseMs: 500,
    startDelayMs: 0,
    mode: "pingpong",
    oneWay: true,
  },

  /**
   * In `loop` mode, the map px over which the platform speeds up as it
   * leaves an end and brakes before the next one. A path shorter than twice
   * this never reaches full speed.
   */
  EASE_DISTANCE: 16,

  /**
   * Gap in world px under which Marli's feet count as on the platform's top.
   * Arcade's separation leaves her exactly on it, so this only absorbs
   * rounding.
   */
  STAND_TOLERANCE: 1,

  /**
   * Look of a platform without an `image`: Phaser's built-in white texture,
   * tinted and stretched to the Tiled rectangle.
   */
  PLACEHOLDER: {
    TEXTURE: "__WHITE",
    COLOR: 0x8a8f98,
    ALPHA: 1,
  },

  /** Under Marli and over the tile layers, like the floor objects. */
  DEPTH: 9,
} as const;
