import type {
  AudioAssetDefinition,
  GlobalAudioManifest,
  LevelAudioManifest,
} from "./types";

/**
 * Global sound effects used across all levels.
 * These are preloaded at game start.
 *
 * Supports both single sounds (AudioAssetConfig) and sound pools (AudioPoolConfig).
 * Pools play a random variation each time, useful for avoiding repetition.
 */
export const GLOBAL_SFX: AudioAssetDefinition[] = [
  // Object manipulation
  {
    key: "sfx.object.drag_loop",
    path: "sound/sfx/object.drag_loop.mp3",
    loop: true,
  },
  {
    key: "sfx.object.drop",
    paths: [
      "sound/sfx/object.drop_1.mp3",
      "sound/sfx/object.drop_2.mp3",
      "sound/sfx/object.drop_3.mp3",
      "sound/sfx/object.drop_4.mp3",
      "sound/sfx/object.drop_5.mp3",
    ],
    avoidRepeat: true,
  },
  // Player movement
  {
    key: "sfx.player.footstep",
    path: "sound/sfx/player.footstep.ogg",
    loop: true,
  },
  { key: "sfx.player.jump", path: "sound/sfx/player.jump.wav" },
  { key: "sfx.player.land", path: "sound/sfx/player.land.wav" },
  // Puzzle/quiz
  { key: "sfx.puzzle.success", path: "sound/sfx/score.ogg" },
  { key: "sfx.puzzle.failure", path: "sound/sfx/puzzle.error.mp3" },
  // Critical time on a timed level, until it gets a sound of its own
  { key: "sfx.timer.alert", path: "sound/sfx/puzzle.error.mp3" },
  // Rewards
  { key: "sfx.badge.unlock", path: "sound/sfx/badge.unlock.mp3" },
  { key: "sfx.level.complete", path: "sound/sfx/score.ogg" },
  { key: "sfx.star.earned", path: "sound/sfx/star_sound.mp3" },
  { key: "sfx.score.gained", path: "sound/sfx/score.ogg" },
  // An AI token picked up, until it gets a sound of its own
  { key: "sfx.token.collect", path: "sound/sfx/score.ogg" },
  { key: "sfx.object.drop", path: "sound/sfx/object.drop_5.mp3" },
];

/**
 * Global audio manifest.
 */
export const GLOBAL_AUDIO_MANIFEST: GlobalAudioManifest = {
  sfx: GLOBAL_SFX,
};

/**
 * Level-specific audio manifests.
 * Each level can define its own background music, which loops while the
 * level is open.
 */
export const LEVEL_AUDIO_MANIFESTS: Record<string, LevelAudioManifest> = {
  office: {
    levelId: "office",
    music: {
      key: "music.level_office.main",
      path: "sound/music/office-ambience.mp3",
    },
    // Marli's phone, which rings when Rodrigo calls her in the office.
    sfx: [
      { key: "sfx.phone.ring", path: "sound/sfx/phone.ring.mp3", loop: true },
    ],
  },
  level_01: {
    levelId: "level_01",
    music: {
      key: "music.level_01.main",
      path: "sound/music/level1.mp3",
    },
  },
  level_02: {
    levelId: "level_02",
    music: {
      key: "music.level_02.main",
      path: "sound/music/level2.mp3",
    },
    // Replaces the level's music while the floor 4 boss fights.
    bossMusic: {
      key: "music.level_02.boss",
      path: "sound/music/boss.mp3",
    },
    // The attacks of the floor 4 boss.
    sfx: [
      { key: "sfx.boss.drill_launch", path: "sound/sfx/boss.drill_launch.mp3" },
      {
        key: "sfx.boss.drill_impact",
        paths: [
          "sound/sfx/boss.drill_impact_1.mp3",
          "sound/sfx/boss.drill_impact_2.mp3",
          "sound/sfx/boss.drill_impact_3.mp3",
          "sound/sfx/boss.drill_impact_4.mp3",
        ],
        avoidRepeat: true,
      },
      { key: "sfx.boss.orb_launch", path: "sound/sfx/boss.orb_launch.mp3" },
      { key: "sfx.boss.orb_impact", path: "sound/sfx/boss.orb_impact.mp3" },
      // A switch of the boss fires its laser.
      { key: "sfx.boss.laser_fire", path: "sound/sfx/boss.laser_fire.mp3" },
      // A beam hits the boss, over the laser's hum.
      { key: "sfx.boss.hit", path: "sound/sfx/boss.hit.mp3" },
    ],
  },
};

/**
 * Get the audio manifest for a specific level.
 */
export function getLevelAudioManifest(
  levelId: string,
): LevelAudioManifest | undefined {
  return LEVEL_AUDIO_MANIFESTS[levelId];
}

/**
 * Get all audio assets that should be preloaded globally.
 */
export function getGlobalAudioAssets(): AudioAssetDefinition[] {
  const assets = [...GLOBAL_AUDIO_MANIFEST.sfx];
  if (GLOBAL_AUDIO_MANIFEST.menuMusic) {
    assets.push(GLOBAL_AUDIO_MANIFEST.menuMusic);
  }
  return assets;
}

/**
 * Get all audio assets for a specific level.
 */
export function getLevelAudioAssets(levelId: string): AudioAssetDefinition[] {
  const manifest = getLevelAudioManifest(levelId);
  if (!manifest) return [];

  const assets: AudioAssetDefinition[] = [];
  if (manifest.music) {
    assets.push(manifest.music);
  }
  if (manifest.bossMusic) {
    assets.push(manifest.bossMusic);
  }
  if (manifest.musicLayers) {
    assets.push(...manifest.musicLayers);
  }
  if (manifest.sfx) {
    assets.push(...manifest.sfx);
  }
  return assets;
}
