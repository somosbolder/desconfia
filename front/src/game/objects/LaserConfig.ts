// ============================================================
//  LASER CONFIG
//  The defaults of a Laser from Tiled, how it is drawn and the
//  timing of the hit and the respawn it causes.
// ============================================================

import type { SfxKey } from "../audio/types";

export const LASER = {
  /** Tiled class of the object. */
  TYPE: "Laser",

  /**
   * Values for the Tiled properties a laser leaves out. Times in ms, the
   * range in map px, as in Tiled.
   */
  DEFAULTS: {
    onMs: 1500,
    offMs: 1500,
    startOffsetMs: 0,
    warningMs: 500,
    direction: "right",
    range: 64,
  },

  /**
   * Thickness of the area that hits Marli, in map px. The crackle of the
   * drawn beam swings inside it.
   */
  BEAM_THICKNESS: 4,

  /** The warning beam blinks on and off every this many ms. */
  WARNING_BLINK_MS: 100,

  /**
   * The drawn beam, a crackling magenta ray, in map px. A wide faint glow,
   * a solid stroke and a pale core are drawn over each other, added to
   * what lies behind.
   */
  LOOK: {
    GLOW_COLOR: 0xff2d78,
    CORE_COLOR: 0xffe3ef,
    GLOW_WIDTH: 3,
    GLOW_ALPHA: 0.25,
    STROKE_WIDTH: 1.5,
    STROKE_ALPHA: 0.75,
    CORE_WIDTH: 0.5,
    /** The warning is a thin straight line, faint and blinking. */
    WARNING_WIDTH: 0.5,
    WARNING_ALPHA: 0.45,
    /** Distance between the bends of the crackle along the beam. */
    CRACKLE_STEP: 4,
    /** How far a bend swings to either side of the beam's line. */
    CRACKLE_AMPLITUDE: 1.5,
    /** The crackle takes a new shape every this many ms. */
    CRACKLE_MS: 60,
    /** Short sparks where the beam ends, up to this long. */
    SPARK_COUNT: 3,
    SPARK_LENGTH: 4,
  },

  /** Over Marli, so the beam reads as hitting her. */
  DEPTH: 21,

  HIT: {
    /** Marli flashes red and the camera shakes, before the fade. */
    FLASH_MS: 400,
    SHAKE_MS: 250,
    SHAKE_INTENSITY: 0.01,
    SOUND: "sfx.puzzle.failure" satisfies SfxKey,
    SOUND_VOLUME: 0.5,
  },

  RESPAWN: {
    /** Each of the fade to black and the fade back in. */
    FADE_MS: 300,
    /** The ring that grows around Marli at the respawn point. */
    GLOW_MS: 450,
    GLOW_COLOR: 0x7fe7ff,
    /** Radius the ring grows to, in map px. */
    GLOW_RADIUS: 24,
  },
} as const;
