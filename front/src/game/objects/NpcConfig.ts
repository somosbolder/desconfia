// ============================================================
//  NPC CONFIG
//  Central NPC configuration file.
// ============================================================

export const NPC_ASSETS = {
  IDLE_SPRITESHEET: {
    key: "npc_idle",
    path: "npcs/maria/maria-idle.png",
    frameWidth: 61,
    frameHeight: 46,
  },
  // Plays when Maria shows up on a hologram spot, and backwards when she
  // leaves one. Optional: without the file she just jumps between spots.
  APPEAR_SPRITESHEET: {
    key: "npc_appear",
    path: "npcs/maria/maria-appear.png",
    frameWidth: 61,
    frameHeight: 46,
  },
} as const;

export const NPC_ANIMS = {
  IDLE: {
    key: "npc_idle_anim",
    spritesheet: NPC_ASSETS.IDLE_SPRITESHEET.key,
    // Idle loop with a hologram glitch in frames 4 to 8.
    frames: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    frameRate: 8,
    repeat: -1,
  },
  APPEAR: {
    key: "npc_appear_anim",
    spritesheet: NPC_ASSETS.APPEAR_SPRITESHEET.key,
    // Every frame of the sheet, once.
    frameRate: 20,
    repeat: 0,
  },
  // The appear animation backwards, once, at the appear frame rate.
  DISAPPEAR: {
    key: "npc_disappear_anim",
  },
} as const;

export const NPC_PHYSICS = {
  SCALE: 5,
  ALPHA: 1,
  INTERACTION_GAP_Y: -70,
  EXCLAMATION_GAP_Y: -150,
} as const;
