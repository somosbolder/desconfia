// ============================================================
//  LEVEL CONFIG
//  Central source of truth for phase settings and dynamic assets.
// ============================================================

import type { RepairContentBundle } from "../../shared/repairs/content";

/** One JSON file per repair terminal, plus the sources they share. */
export type RepairContentPaths = Record<keyof RepairContentBundle, string>;

export interface LevelDefinition {
  id: string;
  levelNumber: number;
  title: string;
  maxStars: number;
  initialGrayscale: number;
  activeMissions: string[];
  map: {
    key: string;
    json: string;
    tileset: string;
    tilesetImg: string;
    tilesetName: string;
  };
  data: {
    npcs: string[];
    collectibles: string[];
    repairs?: RepairContentPaths;
  };
}

export interface LevelAsset {
  key: string;
  path: string;
  frameWidth?: number;
  frameHeight?: number;
}

export interface LevelAssets {
  OTHERS: LevelAsset[];
  COLLECTIBLES: LevelAsset[];
}

// A single empty level: the museum tilemap with floor, walls and the player
// spawn only. No missions, NPCs, collectibles or minigames yet.
export const LEVEL_REGISTRY: Record<string, LevelDefinition> = {
  level_01: {
    id: "level_01",
    levelNumber: 1,
    title: "Fase 1",
    maxStars: 2,
    initialGrayscale: 0.82,
    activeMissions: [],
    map: {
      key: "map_level_01",
      json: "maps/archive-mvp/map.json",
      tileset: "tiles_level_01",
      tilesetImg: "maps/archive-mvp/spritesheet.png",
      tilesetName: "archive",
    },
    data: {
      npcs: ["data/levels/level_01/npcs.json"],
      collectibles: ["data/levels/level_01/collectibles.json"],
      repairs: {
        sources: "data/levels/level_01/repairs/sources.json",
        prompt: "data/levels/level_01/repairs/prompt.json",
        grounding: "data/levels/level_01/repairs/grounding.json",
        verification: "data/levels/level_01/repairs/verification.json",
      },
    },
  },
};

export const LEVEL_ASSETS: Record<string, LevelAssets> = {
  level_01: {
    OTHERS: [],
    COLLECTIBLES: [],
  },
};

export const GLOBAL_ASSETS = [
  { key: "exclamation", path: "misc/exclamation.png" },
  { key: "star", path: "misc/star.png", frameWidth: 32, frameHeight: 32 },
  { key: "interactive_hint_key", path: "misc/interactive_hint_key.png" },
] as const;
