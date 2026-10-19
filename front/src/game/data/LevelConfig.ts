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
    /** One JSON per floor puzzle, in the format of FloorContent.ts. */
    floorPuzzles?: string[];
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

/** Level the game opens on. The office computer leads to level_01. */
export const START_LEVEL_ID = "office";

export const LEVEL_REGISTRY: Record<string, LevelDefinition> = {
  // Where the player spawns. Only the computer, a LevelTransition object in
  // the tilemap, is interactive: it opens the AI terminal and the archive.
  office: {
    id: "office",
    levelNumber: 0,
    title: "Escritório",
    maxStars: 0,
    initialGrayscale: 0,
    activeMissions: [],
    map: {
      key: "map_office",
      json: "maps/office-mvp/map.json",
      tileset: "tiles_office",
      tilesetImg: "maps/office-mvp/spritesheet.png",
      tilesetName: "office",
    },
    data: {
      npcs: [],
      collectibles: [],
    },
  },
  // A single level on the archive tilemap. Floor 1 gates its repair terminal
  // behind the switch puzzle, floor 2 behind the charger puzzle and floor 3
  // behind the battery puzzle. No NPCs or collectibles yet.
  level_01: {
    id: "level_01",
    levelNumber: 1,
    title: "Fase 1",
    maxStars: 2,
    initialGrayscale: 0.82,
    activeMissions: ["andar_1", "andar_2", "andar_3"],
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
      floorPuzzles: [
        "data/levels/level_01/floors/floor_01.json",
        "data/levels/level_01/floors/floor_02.json",
        "data/levels/level_01/floors/floor_03.json",
      ],
    },
  },
};

export const LEVEL_ASSETS: Record<string, LevelAssets> = {
  office: {
    OTHERS: [],
    COLLECTIBLES: [],
  },
  level_01: {
    OTHERS: [
      ...(["blue", "purple", "yellow"] as const).flatMap((color) =>
        (["green", "red"] as const).map((result) => ({
          key: `switch_${color}_to_${result}`,
          path: `misc/switch/switch_${color}_to_${result}.png`,
          frameWidth: 32,
          frameHeight: 20,
        })),
      ),
      {
        key: "repair_terminal_turning_on",
        path: "repair/animations/repair_terminal_turning_on.png",
        frameWidth: 86,
        frameHeight: 86,
      },
      {
        key: "repair_terminal_solved",
        path: "repair/animations/repair_terminal_solved.png",
        frameWidth: 86,
        frameHeight: 86,
      },
      ...[
        "base_off",
        "base_on",
        "base_battery_off",
        "base_battery_on",
        "mark_folder",
        "mark_globe",
      ].map((name) => ({
        key: `charger_${name}`,
        path: `misc/charger/charger_${name}.png`,
      })),
      ...["calculator", "clock", "code"].map((mark) => ({
        key: `battery_${mark}`,
        path: `misc/charger/battery_${mark}.png`,
      })),
    ],
    COLLECTIBLES: [],
  },
};

export const GLOBAL_ASSETS = [
  { key: "exclamation", path: "misc/exclamation.png" },
  { key: "star", path: "misc/star.png", frameWidth: 32, frameHeight: 32 },
  { key: "interactive_hint_key", path: "misc/interactive_hint_key.png" },
] as const;
