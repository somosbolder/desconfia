// ============================================================
//  BOSS CONFIG
//  The boss of a floor whose JSON has a `boss` block: its art,
//  how it moves along the map's paths and how the lasers its
//  switches fire beat it.
// ============================================================

import type { SfxKey } from "../audio/types";
import { PLAYER_DAMAGE } from "./PlayerConfig";

/** Of a drill, in map px per second: 7.5 tiles a second, 1.5 times the boss. */
const DRILL_SPEED = 120;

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
   * a drill each of eight ways once its last frame shows. It takes turns
   * with the aimed attack, and comes first.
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

  /**
   * Its other attack, on the multi attack's timer: it stops, plays this and
   * throws one orb at Marli once its last frame shows.
   */
  AIM_ATTACK: {
    /** Eight frames side by side, as a path under `assets/`. */
    SHEET: {
      key: "boss_aim_attack",
      path: "boss/boss_aim_attack.png",
      frameWidth: 134,
      frameHeight: 87,
    },
    /** Eight frames at 10 a second: the orb leaves 700 ms after it stops. */
    FRAME_RATE: 10,
    /**
     * Where the orb leaves, between its eyes, from the middle of its art, in
     * px of the art.
     */
    LAUNCH: { x: 0, y: 4.5 },
  },

  /** The drills of its multi attack. Each breaks into sparks where it stops. */
  PROJECTILE: {
    /** Its tip points up, as a path under `assets/`. */
    TEXTURE: {
      key: "boss_projectile_drill",
      path: "boss/boss_projectile_drill.png",
    },
    /** In map px per second. */
    SPEED: DRILL_SPEED,
    /**
     * The longest move between two checks, in map px, so a long frame does
     * not carry a drill past a wall or past Marli.
     */
    STEP: 4,
    /** A drill that meets no wall is gone after this much game time, in ms. */
    MAX_FLIGHT_MS: 10000,
    /** Over the boss (20.5), so it reads as thrown, and under the lasers (21). */
    DEPTH: 20.75,
    /** Its sparks: white and the yellows of the drill's art. */
    SPARK_TINTS: [0xffffff, 0xfefbbc, 0xfdf781, 0xfcf55f],
    /** Once per volley, as the eight drills leave. */
    LAUNCH_SOUND: "sfx.boss.drill_launch" satisfies SfxKey,
    /** A drill stopped by a wall or by Marli, a variation at random. */
    IMPACT_SOUND: "sfx.boss.drill_impact" satisfies SfxKey,
  },

  /**
   * The orb of its aimed attack. It flies like a drill, with the drill's
   * step, longest flight and depth, and breaks into sparks where it stops.
   */
  ORB: {
    /** As a path under `assets/`. */
    TEXTURE: {
      key: "boss_projectile_orb",
      path: "boss/boss_projectile_orb.png",
    },
    /** In map px per second: twice a drill's, 15 tiles a second. */
    SPEED: DRILL_SPEED * 2,
    /** Its sparks: white and the pinks of the orb's art. */
    SPARK_TINTS: [0xffffff, 0xffc5ea, 0xff94d8, 0xff76cc],
    /** As it leaves the boss's eyes. */
    LAUNCH_SOUND: "sfx.boss.orb_launch" satisfies SfxKey,
    /** A wall or Marli stopped it. */
    IMPACT_SOUND: "sfx.boss.orb_impact" satisfies SfxKey,
  },

  /**
   * What a drill or an orb breaks into where it stops. They fly out every
   * way, fall with gravity, bounce on the map's tiles, then fade.
   */
  SPARKS: {
    /** Made at run time: a white px the tints color. */
    TEXTURE: "boss_spark",
    /** Side of a spark, in px of the boss's art. */
    SIZE: 2,
    /** Sparks of one drill or orb. */
    COUNT: 14,
    /** Any way, in map px per second. */
    SPEED: { min: 40, max: 120 },
    /** In map px per second squared, lighter than Marli's 750. */
    GRAVITY: 500,
    /** In ms. A spark fades out over it. */
    LIFESPAN: { min: 800, max: 1400 },
    /** Share of its speed a spark keeps as it bounces off a tile. */
    BOUNCE: 0.45,
    /** Share of its sideways speed a spark keeps each time it lands. */
    FRICTION: 0.7,
  },

  /** Laser hits that beat it. */
  HEALTH: 3,

  /** How long a switch keeps its laser on, in ms. */
  LASER_ON_MS: 1000,
  /** As a switch fires its laser. Its hum lasts `LASER_ON_MS`. */
  LASER_SOUND: "sfx.boss.laser_fire" satisfies SfxKey,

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
    /** Four glitched frames side by side, as a path under `assets/`. */
    SHEET: {
      key: "boss_hit",
      path: "boss/boss_hit.png",
      frameWidth: 134,
      frameHeight: 87,
    },
    /**
     * It stops on its path this long after a hit, in ms, and its hit sheet
     * plays `PLAYS` times over it. A hit cuts its attack short.
     */
    STAGGER_MS: 800,
    PLAYS: 2,
    /**
     * It sways side to side while it stops, at most this far from where it
     * stopped, in px of the art, a sway each `MS`. The sway dies out by the
     * end, so it moves on from where it stopped.
     */
    SWAY: { PX: 4, MS: 200 },
    /** The red of Marli's laser hit. */
    TINT: PLAYER_DAMAGE.HIT_TINT,
    /** It turns red this many times, red and back each this long, in ms. */
    BLINKS: 3,
    BLINK_MS: 90,
    SHAKE_MS: 200,
    SHAKE_INTENSITY: 0.006,
    /** A short glitchy crack that reads over the hum of the laser. */
    SOUND: "sfx.boss.hit" satisfies SfxKey,
    /** The file is mixed at its level already. */
    SOUND_VOLUME: 1,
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
