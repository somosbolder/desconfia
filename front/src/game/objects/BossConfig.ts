// ============================================================
//  BOSS CONFIG
//  The boss of a floor whose JSON has a `boss` block: its art,
//  how it moves along the map's paths and how the lasers its
//  switches fire beat it.
// ============================================================

import type { SfxKey } from "../audio/types";
import { PLAYER_DAMAGE } from "./PlayerConfig";

export const BOSS = {
  /** Its flapping loop, four frames side by side, as a path under `assets/`. */
  SHEET: {
    key: "boss",
    path: "boss/boss_animate.png",
    frameWidth: 134,
    frameHeight: 87,
  },
  /** Of the flapping loop. */
  FRAME_RATE: 8,
  /** The still art the HUD shows next to its health. */
  ICON_PATH: "boss/boss.png",

  /** World px per px of the art: 402x261, about Marli's height. */
  SCALE: 3,

  /** Along its paths, in map px per second: 5 tiles a second. */
  SPEED: 80,

  /**
   * Every so often along its paths, it stops, plays this attack and throws
   * a drill each of eight ways once its last frame shows.
   */
  MULTI_ATTACK: {
    /** Seven frames side by side, as a path under `assets/`. */
    SHEET: {
      key: "boss_multi_attack",
      path: "boss/boss_multi_attack.png",
      frameWidth: 134,
      frameHeight: 87,
    },
    /** Seven frames at 10 a second: the drills leave 600 ms after it stops. */
    FRAME_RATE: 10,
    /**
     * Game time it moves before each attack, drawn anew between these, in
     * ms. It counts from the start of the fight, then from each throw.
     */
    MIN_DELAY_MS: 5000,
    MAX_DELAY_MS: 9000,
  },

  /** The drills of its attack. */
  PROJECTILE: {
    /** Its tip points up, as a path under `assets/`. */
    TEXTURE: { key: "boss_projectile", path: "boss/boss_projectile.png" },
    /** It bursts where it stops, three frames side by side. */
    BURST_SHEET: {
      key: "boss_projectile_destroy",
      path: "boss/boss_projectile_destroy.png",
      frameWidth: 17,
      frameHeight: 22,
    },
    BURST_FRAME_RATE: 12,
    /** In map px per second: 7.5 tiles a second, 1.5 times the boss. */
    SPEED: 120,
    /**
     * The longest move between two checks, in map px, so a long frame does
     * not carry a drill past a wall or past Marli.
     */
    STEP: 4,
    /** A drill that meets no wall is gone after this much game time, in ms. */
    MAX_FLIGHT_MS: 10000,
    /** Over the boss (20.5), so it reads as thrown, and under the lasers (21). */
    DEPTH: 20.75,
  },

  /** Laser hits that beat it. */
  HEALTH: 3,

  /** How long a switch keeps its laser on, in ms. */
  LASER_ON_MS: 1000,

  /**
   * Object layers that hold its paths, each named this prefix and a number:
   * BossPathPattern1, BossPathPattern2... Each turn runs all of them once, in
   * a new random order.
   */
  PATTERN_LAYER_PREFIX: "BossPathPattern",

  /**
   * Share of the art cut from each side before its touch sends Marli back,
   * so the tips of its wings and legs do not count. A beam hits the whole
   * art.
   */
  CONTACT_INSET: 0.2,

  /**
   * Over Marli (20), so its touch reads, and under the lasers (21), so a
   * beam reads as hitting it.
   */
  DEPTH: 20.5,

  /** It fades in and grows from this share of its size where its path starts. */
  APPEAR: {
    MS: 600,
    FROM_SCALE: 0.5,
  },

  HIT: {
    /** The red of Marli's laser hit. */
    TINT: PLAYER_DAMAGE.HIT_TINT,
    /** It turns red this many times, red and back each this long, in ms. */
    BLINKS: 3,
    BLINK_MS: 90,
    SHAKE_MS: 200,
    SHAKE_INTENSITY: 0.006,
    SOUND: "sfx.puzzle.success" satisfies SfxKey,
    SOUND_VOLUME: 0.6,
  },

  DEFEAT: {
    /** After its last blink, it grows and fades out, in ms. */
    MS: 700,
    TO_SCALE: 1.3,
    SHAKE_MS: 400,
    SHAKE_INTENSITY: 0.012,
    SOUND: "sfx.star.earned" satisfies SfxKey,
  },

  SWITCH: {
    /** Same reach as the floor switches, from Marli's feet to its base. */
    RANGE: 120,
    /** With the floor switches. */
    DEPTH: 10,
    /**
     * The art of every boss switch, whatever its Tiled `texture`: the red
     * lever that turns gray as it fires.
     */
    SHEET: {
      key: "switch_red_to_gray",
      path: "misc/switch/switch_red_to_gray.png",
      frameWidth: 32,
      frameHeight: 20,
    },
    /** The frame a switch rests on while it answers E. */
    READY_FRAME: 0,
    /** The frame it rests on while it does not, after it fired or locked. */
    SPENT_FRAME: 3,
    /** Of the switch and arrow animations, as on the floor switches. */
    FRAME_RATE: 10,
    /** Bobs over the switch that answers E. */
    ARROW_SHEET: "arrow_indicator",
    /** Gap between the switch's top and the arrow, in px of the art. */
    ARROW_GAP: 2,
    ARROW_DEPTH: 12,
  },
} as const;
