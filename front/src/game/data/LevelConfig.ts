// ============================================================
//  LEVEL CONFIG
//  Central source of truth for phase settings and dynamic assets.
// ============================================================

import type { AiChatFiles } from "../../shared/aiChat/content";
import type { RepairContentBundle } from "../../shared/repairs/content";
import { AI_TOKEN_SHEET } from "../constants/AiTokenConfig";
import { BOSS } from "../objects/BossConfig";
import type { MissionClockConfig } from "../systems/missionClock";

/**
 * One JSON file per repair terminal, plus the terminal frame and the
 * sources they share. The Fase 2 block terminals are optional: a mapped type
 * keeps their `?`, where Record would not.
 */
export type RepairContentPaths = {
  [K in keyof RepairContentBundle]: string;
};

/**
 * The conversation JSON, plus the frame and the sources of its terminal.
 * Rodrigo's calls are optional: a level the computer leads to may have none.
 */
export type AiChatPaths = Record<
  Exclude<keyof AiChatFiles, "calls">,
  string
> & {
  calls?: string;
};

/** A video that plays inside one of Rodrigo's calls. */
export interface CallVideo {
  /** Video under `assets/`. */
  src: string;
  /** Index of the call's line the video follows. Another line follows it. */
  afterLine: number;
  /**
   * Ambient light of the office once the video ends. It fades in before
   * the call goes on, and stays for the rest of the story.
   */
  ambientAfter?: number;
}

/** Light every object gets when its level sets no `ambientColor`. */
export const DEFAULT_AMBIENT_COLOR = 0xd9d9d9;

export interface LevelDefinition {
  id: string;
  levelNumber: number;
  title: string;
  maxStars: number;
  initialGrayscale: number;
  /** Ambient light of the level. Without it, the Game scene's default. */
  ambientColor?: number;
  activeMissions: string[];
  /** Countdown that ends the level in Game Over. Without it, no clock. */
  clock?: MissionClockConfig;
  /**
   * Video under `assets/` that plays once per run when the loading screen
   * hides, before the level's briefing.
   */
  introVideo?: string;
  /**
   * Video in Rodrigo's call after this level, the `debriefing` of its office
   * terminal. It plays once the call moves past its line. ESC before that
   * line ends the call, and the video plays right away.
   */
  debriefingVideo?: CallVideo;
  /**
   * Ambient light of the office once Rodrigo's call after this level
   * begins. It fades in as he speaks and stays for the rest of the story.
   * A debriefing video's `ambientAfter` takes its place.
   */
  debriefingAmbient?: number;
  /**
   * Video under `assets/` that plays once every mission is done, before
   * Maria's farewell and the result.
   */
  victoryVideo?: string;
  /**
   * Video under `assets/` that plays once the clock runs out, before the
   * Game Over panel.
   */
  defeatVideo?: string;
  /**
   * Level the office computer leads to once this one is completed, in this
   * run or in the saved progress.
   */
  nextLevelId?: string;
  map: {
    key: string;
    json: string;
    tileset: string;
    tilesetImg: string;
    tilesetName: string;
  };
  data: {
    collectibles: string[];
    repairs?: RepairContentPaths;
    /** One JSON per floor puzzle, in the format of FloorContent.ts. */
    floorPuzzles?: string[];
    /**
     * Conversations with the AI that the level's computer opens, one per
     * level the computer leads to, keyed by that level's id.
     */
    aiChat?: Record<string, AiChatPaths>;
    /** Context blocks and their lines, in the format of ContextBlockContent.ts. */
    contextBlocks?: string;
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

const MINUTE_MS = 60_000;

/**
 * Fase 2's clock: 12 minutes of play, one per hour of emergency power in
 * the story, with alerts at 06:00 and 02:00. Mini-GDD of Fase 2, section 05.
 */
const LEVEL_02_CLOCK: MissionClockConfig = {
  durationMs: 12 * MINUTE_MS,
  alertsAtMs: [6 * MINUTE_MS, 2 * MINUTE_MS],
};

/**
 * Level the game opens on. The office computer leads to level_01, and to
 * the next level once that one is completed.
 */
export const START_LEVEL_ID = "office";

const LEVEL_01_REPAIRS: RepairContentPaths = {
  frame: "data/levels/level_01/terminal.json",
  sources: "data/levels/level_01/repairs/sources.json",
  prompt: "data/levels/level_01/repairs/prompt.json",
  grounding: "data/levels/level_01/repairs/grounding.json",
  verification: "data/levels/level_01/repairs/verification.json",
  supervision: "data/levels/level_01/repairs/supervision.json",
};

const LEVEL_02_REPAIRS: RepairContentPaths = {
  frame: "data/levels/level_02/terminal.json",
  sources: "data/levels/level_02/repairs/sources.json",
  prompt: "data/levels/level_02/repairs/prompt.json",
  grounding: "data/levels/level_02/repairs/grounding.json",
  verification: "data/levels/level_02/repairs/verification.json",
  supervision: "data/levels/level_02/repairs/supervision.json",
  context: "data/levels/level_02/repairs/context.json",
  ambiguity: "data/levels/level_02/repairs/ambiguity.json",
  protocol: "data/levels/level_02/repairs/protocol.json",
};

export const LEVEL_REGISTRY: Record<string, LevelDefinition> = {
  // Where the player spawns, and where Rodrigo briefs Marli. Only the
  // computer, a LevelTransition object in the tilemap, is interactive: it
  // opens the Sof-IA terminal, which leads to the archive. The terminal
  // shows the frame and the sources of the archive's repair terminals.
  // Each level the computer leads to has its own terminal conversation.
  office: {
    id: "office",
    levelNumber: 0,
    title: "Escritório",
    maxStars: 0,
    initialGrayscale: 0,
    activeMissions: [],
    introVideo: "videos/Introducao_fase_1.mp4",
    map: {
      key: "map_office",
      json: "maps/office-mvp/map.json",
      tileset: "tiles_office",
      tilesetImg: "maps/office-mvp/spritesheet.png",
      tilesetName: "office",
    },
    data: {
      collectibles: [],
      aiChat: {
        level_01: {
          frame: LEVEL_01_REPAIRS.frame,
          chat: "data/levels/level_01/chat.json",
          calls: "data/levels/level_01/calls.json",
          sources: LEVEL_01_REPAIRS.sources,
        },
        level_02: {
          frame: LEVEL_02_REPAIRS.frame,
          chat: "data/levels/level_02/chat.json",
          calls: "data/levels/level_02/calls.json",
          sources: LEVEL_02_REPAIRS.sources,
        },
      },
    },
  },
  // A single level on the archive tilemap. Floor 1 gates its repair terminal
  // behind the switch puzzle, floor 2 behind the charger puzzle and floor 3
  // behind the chip puzzle. Floor 4 has no challenge: its supervision
  // terminal turns on when the player flips the switch at the top of the
  // floor, and spends AI tokens. The map's `Token` points are those tokens.
  level_01: {
    id: "level_01",
    levelNumber: 1,
    title: "Fase 1",
    maxStars: 2,
    initialGrayscale: 0.82,
    activeMissions: ["andar_1", "andar_2", "andar_3", "andar_4"],
    // The TV news Rodrigo reports: the blackout that opens Fase 2.
    // The blackout reaches the office once the video ends.
    debriefingVideo: {
      src: "videos/Introducao_fase_2.mp4",
      afterLine: 4,
      ambientAfter: 0x56607a,
    },
    nextLevelId: "level_02",
    map: {
      key: "map_level_01",
      json: "maps/archive-mvp/map.json",
      tileset: "tiles_level_01",
      tilesetImg: "maps/archive-mvp/spritesheet.png",
      tilesetName: "archive",
    },
    data: {
      collectibles: [],
      repairs: LEVEL_01_REPAIRS,
      floorPuzzles: [
        "data/levels/level_01/floors/floor_01.json",
        "data/levels/level_01/floors/floor_02.json",
        "data/levels/level_01/floors/floor_03.json",
        "data/levels/level_01/floors/floor_04.json",
      ],
    },
  },
  // The blackout level, on the archive2 tilemap: the same map as level_01
  // with the red tileset. Its missions have their own ids. Floors 1 to 3
  // read the context blocks Marli carries in her backpack. On floor 4, the
  // supervision terminal turns on once the player beats the boss with the
  // lasers of the floor's two switches. The office computer leads to it
  // once level_01 is done, and Rodrigo calls once it is won.
  level_02: {
    id: "level_02",
    levelNumber: 2,
    title: "Fase 2",
    maxStars: 2,
    initialGrayscale: 0.82,
    // Darker than the default, so the red siren beams stand out.
    ambientColor: 0x6e6e6e,
    // Winning it brings the power back: the office lights return.
    debriefingAmbient: DEFAULT_AMBIENT_COLOR,
    clock: LEVEL_02_CLOCK,
    // The city gets its power back, or stays dark when time runs out.
    victoryVideo: "videos/Vitoria_fase_2.mp4",
    defeatVideo: "videos/Derrota_fase_2.mp4",
    activeMissions: [
      "fase_2_andar_1",
      "fase_2_andar_2",
      "fase_2_andar_3",
      "fase_2_andar_4",
    ],
    map: {
      key: "map_level_02",
      json: "maps/archive2-mvp/map.json",
      tileset: "tiles_level_02",
      tilesetImg: "maps/archive2-mvp/spritesheet.png",
      tilesetName: "archive2",
    },
    data: {
      collectibles: [],
      repairs: LEVEL_02_REPAIRS,
      floorPuzzles: [
        "data/levels/level_02/floors/floor_01.json",
        "data/levels/level_02/floors/floor_02.json",
        "data/levels/level_02/floors/floor_03.json",
        "data/levels/level_02/floors/floor_04.json",
      ],
      contextBlocks: "data/levels/level_02/context_blocks.json",
    },
  },
};

/**
 * Switches, chargers, chips, terminals and AI tokens of the archive
 * floors.
 */
const ARCHIVE_ASSETS: LevelAsset[] = [
  ...(["blue", "purple", "red", "yellow"] as const).flatMap((color) =>
    (["green", "red"] as const).map((result) => ({
      key: `switch_${color}_to_${result}`,
      path: `misc/switch/switch_${color}_to_${result}.png`,
      frameWidth: 32,
      frameHeight: 20,
    })),
  ),
  {
    key: "switch_red_to_green",
    path: "misc/switch/switch_red_to_green.png",
    frameWidth: 32,
    frameHeight: 20,
  },
  {
    key: "repair_terminal_turning_on",
    path: "repair/animations/repair_terminal_turning_on.png",
    frameWidth: 86,
    frameHeight: 73,
  },
  {
    key: "repair_terminal_solved",
    path: "repair/animations/repair_terminal_solved.png",
    frameWidth: 86,
    frameHeight: 73,
  },
  ...[
    "base_off",
    "base_on",
    "base_chip_off",
    "base_chip_on",
    "mark_folder",
    "mark_globe",
  ].map((name) => ({
    key: `charger_${name}`,
    path: `misc/charger/charger_${name}.png`,
  })),
  // Fase 1 chips are tools. Fase 2 chips are Sof-IA's models: the agile, the
  // multimodal and the analytical.
  ...["calculator", "clock", "code", "bolt", "eye", "bulb"].map((mark) => ({
    key: `ic_chip_${mark}`,
    path: `misc/charger/ic_chip_${mark}.png`,
  })),
  {
    key: "arrow_indicator",
    path: "misc/arrow_indicator.png",
    frameWidth: 14,
    frameHeight: 20,
  },
  {
    key: AI_TOKEN_SHEET.key,
    path: AI_TOKEN_SHEET.path,
    frameWidth: AI_TOKEN_SHEET.frameWidth,
    frameHeight: AI_TOKEN_SHEET.frameHeight,
  },
];

export const LEVEL_ASSETS: Record<string, LevelAssets> = {
  office: {
    OTHERS: [],
    COLLECTIBLES: [],
  },
  level_01: {
    OTHERS: ARCHIVE_ASSETS,
    COLLECTIBLES: [],
  },
  level_02: {
    // The boss of floor 4, its attacks and its switches.
    OTHERS: [
      ...ARCHIVE_ASSETS,
      { ...BOSS.SHEET },
      { ...BOSS.MULTI_ATTACK.SHEET },
      { ...BOSS.AIM_ATTACK.SHEET },
      { ...BOSS.HIT.SHEET },
      { ...BOSS.PROJECTILE.TEXTURE },
      { ...BOSS.ORB.TEXTURE },
      { ...BOSS.SWITCH.SHEET },
      // The charger marks of floor 1. Fase 1 loads its own marks under
      // other keys, since the loader skips a key it already has.
      ...["paperclip", "funnel"].map((mark) => ({
        key: `charger_mark_${mark}`,
        path: `misc/charger/charger_mark_${mark}.png`,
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
