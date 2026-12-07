// ============================================================
//  PLAYER CONFIG
//  Central Player configuration file.
//  All macros/constants used to instantiate and
//  control the Player object must be defined here.
// ============================================================

import type { SfxKey } from "../audio/types";
import { LayoutConfig } from "../constants/LayoutConfig";

// ------------------------------------------------------------
// ASSETS
// ------------------------------------------------------------
export const PLAYER_ASSETS = {
  WALK_SPRITESHEET: {
    key: "player_walk",
    path: "player/animations/marli-walking.png",
    frameWidth: 80,
    frameHeight: 46,
  },
  IDLE_SPRITESHEET: {
    key: "player_idle",
    path: "player/animations/marli-idle.png",
    frameWidth: 68,
    frameHeight: 46,
  },
  JUMP_SPRITESHEET: {
    key: "player_jump",
    path: "player/animations/marli-jumping.png",
    frameWidth: 80,
    frameHeight: 47,
  },
  CLIMB_SPRITESHEET: {
    key: "player_climb",
    path: "player/animations/climbing.png",
    frameWidth: 48,
    frameHeight: 46,
  },
  PUSHING_SPRITESHEET: {
    key: "player_pushing",
    path: "player/animations/marli-pushing.png",
    frameWidth: 54,
    frameHeight: 46,
  },
  CARRYING_IDLE_SPRITESHEET: {
    key: "player_carrying_idle",
    path: "player/animations/marli-carrying-idle.png",
    frameWidth: 68,
    frameHeight: 47,
  },
  CARRYING_WALK_SPRITESHEET: {
    key: "player_carrying_walk",
    path: "player/animations/marli-carrying-walk.png",
    frameWidth: 68,
    frameHeight: 47,
  },
  CARRYING_JUMP_SPRITESHEET: {
    key: "player_carrying_jump",
    path: "player/animations/marli-carrying-jump.png",
    frameWidth: 68,
    frameHeight: 47,
  },
  BACK_SPRITESHEET: {
    key: "player_back",
    path: "player/animations/marli-walk-north.png",
    frameWidth: 80,
    frameHeight: 46,
  },
  BACK_CARRYING_SPRITESHEET: {
    key: "player_back_carrying",
    path: "player/animations/carrying_north_walk.png",
    frameWidth: 48,
    frameHeight: 44,
  },
  FRONT_SPRITESHEET: {
    key: "player_front",
    path: "player/animations/marli-walk-south.png",
    frameWidth: 80,
    frameHeight: 47,
  },
  FRONT_CARRYING_SPRITESHEET: {
    key: "player_front_carrying",
    path: "player/animations/carrying_south_walk.png",
    frameWidth: 48,
    frameHeight: 44,
  },
  IDLE_SOUTH_SPRITESHEET: {
    key: "player_idle_south",
    path: "player/animations/marli-idle-south.png",
    frameWidth: 80,
    frameHeight: 47,
  },
  CARRY_IDLE_SOUTH_SPRITESHEET: {
    key: "player_carry_idle_south",
    path: "player/animations/carrying_south_idle.png",
    frameWidth: 48,
    frameHeight: 44,
  },
  ANSWER_PHONE_SPRITESHEET: {
    key: "player_answer_phone",
    path: "player/animations/marli_answer_phone.png",
    frameWidth: 68,
    frameHeight: 68,
  },
  PHONE_IDLE_SPRITESHEET: {
    key: "player_phone_idle",
    path: "player/animations/marli_answer_phone_idle.png",
    frameWidth: 68,
    frameHeight: 68,
  },
  SOUNDS: {},
} as const;

// ------------------------------------------------------------
// SPAWN / INITIAL POSITION
// ------------------------------------------------------------
export const PLAYER_SPAWN = {
  X: 300,
  Y: 400, // Adjusted for a more reasonable starting Y in museum scenes
  TEXTURE: PLAYER_ASSETS.WALK_SPRITESHEET.key, // texture used in the constructor
} as const;

// ------------------------------------------------------------
// STATS
// ------------------------------------------------------------
export const PLAYER_STATS = {
  HP: 3,
  INITIAL_COINS: 0,
} as const;

// ------------------------------------------------------------
// PHYSICS
// ------------------------------------------------------------
export const PLAYER_PHYSICS = {
  SCALE: LayoutConfig.GAME.MAP_SCALE - 0.5,

  /**
   * Hitbox size (setSize) for the default (walk/idle/carry/back/front)
   * states. Its offset is derived dynamically from the active frame's
   * dimensions in Player.setPhysicsBodyForVisualScale — centered
   * horizontally, foot-anchored vertically — since those spritesheets
   * don't all share the same frame size.
   */
  HITBOX: {
    WIDTH: 12,
    HEIGHT: 38,
  },

  /**
   * Transparent padding below the character's feet in the carry-jump frames.
   * Subtracted from the foot-anchored offset so the hitbox tracks the sprite,
   * not the canvas. marli-carrying-jump.png shares the other carry frames'
   * 47px canvas with the feet on its bottom edge, so there is none to remove.
   */
  CARRY_JUMP_FOOT_PADDING: 0,

  /**
   * Extra vertical padding in the carry-jump canvas versus the other carry
   * frames. Subtracted from the frame height anywhere the carried item's
   * offset is derived from it, so the item doesn't jump further from the
   * player just because that texture's canvas is taller.
   * marli-carrying-jump.png is as tall as the other carry frames (47px).
   */
  CARRY_JUMP_CANVAS_PADDING: 0,

  /**
   * Transparent padding below the character's feet in the idle frames.
   * Subtracted from the foot-anchored offset so the idle hitbox tracks the
   * sprite, not the canvas. marli-idle.png's feet sit on the bottom edge of
   * its 46px canvas, so there is none to remove.
   */
  IDLE_FOOT_PADDING: 0,

  /**
   * Transparent padding below the character's feet in the phone call
   * frames. marli_answer_phone.png and marli_answer_phone_idle.png draw her
   * 46px tall on a 68px canvas, with 11 empty rows above and below her.
   */
  PHONE_FOOT_PADDING: 11,

  /**
   * Shifts the sprite 1px lower relative to the foot-anchored hitbox so the
   * character reads as standing on top of platforms rather than floating.
   */
  GROUND_VISUAL_OFFSET: 1,

  DAMPING: true,
  DRAG: { Y: 1, X: 0.000001 },

  GRAVITY: {
    X: 0,
    Y: 4500,
  },

  MAX_VELOCITY: {
    X: 3000,
    Y: 1300,
  },
} as const;

// ------------------------------------------------------------
// MOVEMENT
// ------------------------------------------------------------
export const PLAYER_MOVEMENT = {
  /** Normal horizontal acceleration */
  WALK_ACCELERATION: 150,

  /** Vertical jump velocity */
  JUMP_VELOCITY_Y: -1400,

  /** Vertical speed when climbing ladders */
  CLIMB_SPEED_Y: 600,

  /** Acceleration when pushing/pulling items */
  PUSH_ACCELERATION: 30,

  /** Maximum distance to grab an item */
  GRAB_DISTANCE: 80,

  /**
   * Speed of the walk up to an NPC before a talk, in px/s. About the top
   * speed of her own walk.
   */
  APPROACH_SPEED: 580,

  /**
   * Game time after which that walk ends where she is, in ms. A wall or a
   * long fall can keep her from the spot.
   */
  APPROACH_TIMEOUT_MS: 3000,
} as const;

// ------------------------------------------------------------
// BACKPACK LOAD
// ------------------------------------------------------------
export const BACKPACK_LOAD = {
  /** Weight Marli carries without losing her full jump. */
  CAPACITY: 1,

  /**
   * Walk speed and jump height by weight carried, as a share of the
   * unloaded ones. A weight past the last entry uses the last. Starting
   * values of the Fase 2 proposal: the full jump climbs about 2 tiles, the
   * one with 2 blocks about 1.2 and the one with 3 about 0.7.
   */
  BY_WEIGHT: [
    { speed: 1, jumpHeight: 1 },
    { speed: 0.9, jumpHeight: 1 },
    { speed: 0.75, jumpHeight: 0.6 },
    { speed: 0.6, jumpHeight: 0.35 },
  ],
} as const;

// ------------------------------------------------------------
// DAMAGE / KNOCKBACK
// ------------------------------------------------------------
export const PLAYER_DAMAGE = {
  /** Hit-stun duration in ms */
  HIT_STUN_DURATION_MS: 400,

  /** Vertical knockback velocity */
  KNOCKBACK_VELOCITY_Y: -1700,

  /** Horizontal knockback multiplier (× dirX) */
  KNOCKBACK_VELOCITY_X: 1500,

  /** Flash color on taking damage (red) */
  HIT_TINT: 0xff0000,
} as const;

// ------------------------------------------------------------
// ANIMATIONS
// ------------------------------------------------------------
export const PLAYER_ANIMS = {
  IDLE: {
    key: "idle",
    spritesheet: PLAYER_ASSETS.IDLE_SPRITESHEET.key,
    frames: [0, 1, 2, 3],
    frameRate: 4,
    repeat: -1,
  },
  WALK: {
    key: "walk",
    spritesheet: PLAYER_ASSETS.WALK_SPRITESHEET.key,
    frames: [0, 1, 2, 3, 4, 5],
    frameRate: 8,
    repeat: -1,
  },
  CARRY_IDLE: {
    key: "carry_idle",
    spritesheet: PLAYER_ASSETS.CARRYING_IDLE_SPRITESHEET.key,
    frames: [0, 1, 2, 3, 4],
    frameRate: 4,
    repeat: -1,
  },
  CARRY_WALK: {
    key: "carry_walk",
    spritesheet: PLAYER_ASSETS.CARRYING_WALK_SPRITESHEET.key,
    frames: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    frameRate: 12,
    repeat: -1,
  },
  JUMP: {
    key: "jump",
    spritesheet: PLAYER_ASSETS.JUMP_SPRITESHEET.key,
    frames: [1, 2, 3, 4, 5, 6, 7],
    frameRate: 10,
    repeat: 0,
  },
  CARRY_JUMP: {
    key: "carry_jump",
    spritesheet: PLAYER_ASSETS.CARRYING_JUMP_SPRITESHEET.key,
    frames: [1, 2, 3, 4, 5, 6, 7, 8],
    frameRate: 10,
    repeat: 0,
  },

  CLIMB: {
    key: "climb",
    spritesheet: PLAYER_ASSETS.CLIMB_SPRITESHEET.key,
    frames: [0, 1, 2, 3],
    frameRate: 5,
    repeat: -1,
  },
  CLIMB_DOWN: {
    key: "climb_down",
    spritesheet: PLAYER_ASSETS.CLIMB_SPRITESHEET.key,
    frames: [3, 2, 1, 0],
    frameRate: 5,
    repeat: -1,
  },
  BACK: {
    key: "back",
    spritesheet: PLAYER_ASSETS.BACK_SPRITESHEET.key,
    frames: [0, 1, 2, 3, 4, 5, 6, 7],
    frameRate: 15,
    repeat: -1,
  },
  BACK_CARRYING: {
    key: "back_carrying",
    spritesheet: PLAYER_ASSETS.BACK_CARRYING_SPRITESHEET.key,
    frames: [0, 1, 2, 3, 4, 5, 6, 7],
    frameRate: 15,
    repeat: -1,
  },
  FRONT: {
    key: "front",
    spritesheet: PLAYER_ASSETS.FRONT_SPRITESHEET.key,
    frames: [0, 1, 2, 3, 4, 5, 6, 7],
    frameRate: 15,
    repeat: -1,
  },
  FRONT_CARRYING: {
    key: "front_carrying",
    spritesheet: PLAYER_ASSETS.FRONT_CARRYING_SPRITESHEET.key,
    frames: [0, 1, 2, 3, 4, 5, 6],
    frameRate: 15,
    repeat: -1,
  },
  IDLE_SOUTH: {
    key: "idle_south",
    spritesheet: PLAYER_ASSETS.IDLE_SOUTH_SPRITESHEET.key,
    frames: [0, 1, 2, 3],
    frameRate: 4,
    repeat: -1,
  },
  CARRY_IDLE_SOUTH: {
    key: "carry_idle_south",
    spritesheet: PLAYER_ASSETS.CARRY_IDLE_SOUTH_SPRITESHEET.key,
    frames: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16],
    frameRate: 7,
    repeat: -1,
  },

  /**
   * Grabbing / Pushing animations. Frame 0 of the pushing sheet is Marli
   * holding still, facing the item; frames 1 to 5 are the push, mirrored
   * when she moves left.
   */
  GRAB_IDLE: {
    key: "grab_idle",
    spritesheet: PLAYER_ASSETS.PUSHING_SPRITESHEET.key,
    frames: [0],
    frameRate: 13,
    repeat: -1,
  },
  PUSH: {
    key: "push",
    spritesheet: PLAYER_ASSETS.PUSHING_SPRITESHEET.key,
    frames: [1, 2, 3, 4, 5],
    frameRate: 8,
    repeat: -1,
  },

  /**
   * Phone call. She takes the phone out of her pocket up to her ear, and
   * the same frames backwards put it away. The first frame matches her
   * idle and the last one the loop she keeps while she talks.
   */
  ANSWER_PHONE: {
    key: "answer_phone",
    spritesheet: PLAYER_ASSETS.ANSWER_PHONE_SPRITESHEET.key,
    frames: [0, 1, 2, 3, 4, 5, 6, 7, 8],
    frameRate: 10,
    repeat: 0,
  },
  PHONE_IDLE: {
    key: "phone_idle",
    spritesheet: PLAYER_ASSETS.PHONE_IDLE_SPRITESHEET.key,
    frames: [0, 1, 2, 3, 4, 5, 6, 7, 8],
    frameRate: 8,
    repeat: -1,
  },

  /** Initial animation on player creation */
  INITIAL_ANIM: "idle",
} as const;

// ------------------------------------------------------------
// PHONE CALL
// ------------------------------------------------------------
export const PLAYER_PHONE = {
  /** Her ringtone, which loops until she answers. */
  RING_SOUND: "sfx.phone.ring" satisfies SfxKey,

  /** Volume of the ringtone, as a share of the SFX volume. */
  RING_VOLUME: 0.15,
} as const;

// ------------------------------------------------------------
// EVENTS (scene.events.emit / on)
// ------------------------------------------------------------
export const PLAYER_EVENTS = {} as const;
