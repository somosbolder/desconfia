export interface StarsChangedData {
  current: number;
  total: number;
  score: number;
}

export interface StepProgress {
  filled: number;
  total: number;
}

export interface QuestProgressData {
  missionId: string;
  missionTitle: string;
  collectedInfos: string[];
  totalSteps: number;
  steps?: { infoKey: string; text: string }[];
  stepProgress?: StepProgress[];
}

export interface ItemCollectedData {
  itemId: string;
  itemName: string;
  category: string;
}

export interface GamePauseData {
  reason: string;
}

export interface GameResumeData {
  reason: string;
}

export interface BadgeUnlockedData {
  badgeId: string;
  badgeName: string;
  iconKey: string;
}

export interface CollectiblesSyncData {
  entries: {
    id: string;
    name: string;
    category: string;
    collected: boolean;
    educational?: { description: string; medium?: string; opinion?: string };
    metadata?: {
      title: string;
      author?: string;
      year?: string;
      place?: string;
    };
  }[];
}

/** `alert` marks a danger, like the clock running out. Default `info`. */
export type ToastTone = "info" | "alert";

export interface ToastShowData {
  message: string;
  duration: number;
  tone?: ToastTone;
}

export interface DialogueShowData {
  lines: DialogueLine[];
  callbackId: string;
  /**
   * Where the bubble points. Without it, the lines of a speaker without a
   * place in `speakerPositions` show at the top of the screen, with no tail.
   */
  worldPosition?: { x: number; y: number };
  /**
   * Where the bubble points for the lines of a given speaker. Lines of any
   * other speaker use `worldPosition`.
   */
  speakerPositions?: SpeakerPositions;
}

export interface DialogueConfirmData {
  message: string;
  speakerName: string;
  callbackId: string;
  worldPosition?: { x: number; y: number };
}

export interface DialogueCompletedData {
  callbackId: string;
  confirmed?: boolean;
}

export interface DialogueCameraSyncData {
  worldViewX: number;
  worldViewY: number;
  zoom: number;
}

export interface CanvasViewportData {
  /** Canvas's CSS-pixel offset from #game-container's top-left (letterbox offset). */
  left: number;
  top: number;
  /** Canvas's actual displayed CSS-pixel size. */
  width: number;
  height: number;
  /** Displayed size divided by the base game resolution (LayoutConfig.GAME.WIDTH/HEIGHT). */
  scaleX: number;
  scaleY: number;
}

import type { UserProgressState } from "@/game/types/ProgressionTypes";
import type {
  DialogueLine,
  SpeakerPositions,
} from "@/shared/dialogue/speakerLine";
import type { RepairKind } from "@/shared/repairs/content";
import type { IntroConfig } from "@/ui/intro/types";

export interface RepairEventData {
  instanceId: string;
  kind: RepairKind;
}

/** The level a LevelTransition object in the tilemap leads to. */
export interface LevelTransitionEventData {
  targetLevelId: string;
}

/** One piece of information of a context block. */
export interface BlockSnippet {
  /** Stable key: the repair terminals and their progress use it. */
  id: string;
  /** Short name over the text, like a file name. */
  label?: string;
  text: string;
}

/** A context block as the backpack and the repair terminals show it. */
export interface BackpackBlock {
  id: string;
  title: string;
  date: string;
  theme: string;
  weight: number;
  snippets: BlockSnippet[];
  source?: string;
}

/** What Marli carries, and the weight she carries without losing her jump. */
export interface BackpackState {
  blocks: BackpackBlock[];
  weight: number;
  capacity: number;
}

/** The AI tokens Marli has: those she collected, less those Sof-IA spent. */
export interface AiTokensData {
  balance: number;
}

/** The hits a floor's boss still takes before it is beaten, of `total`. */
export interface BossHealthData {
  remaining: number;
  total: number;
}

/**
 * Tokens still missing on a floor whose elevator up asks for them, and the
 * floor that elevator goes to.
 */
export interface AiTokenShortfallData {
  missing: number;
  toFloor: number;
}

/** The floor Marli is on, out of the floors the level has. */
export interface PlayerFloorData {
  floor: number;
  total: number;
}

/** One rubric dimension of the result panel, in points out of its weight. */
export interface RubricResult {
  name: string;
  /** What the floor assessed, in one plain line. */
  description: string;
  points: number;
  maxPoints: number;
  /** Errors on the floor challenge and on its repair. */
  errors: number;
}

/** What the result panel shows once the level is complete. */
export interface LevelResult {
  /** Stars earned, in quarter steps. */
  stars: number;
  maxStars: number;
  rubrics: RubricResult[];
}

export interface RepairAttemptData extends RepairEventData {
  correct: boolean;
  /** How many answers were wrong in this attempt. */
  wrongCount: number;
  /**
   * Ids of the options picked, or `target:option` when the option goes
   * somewhere. Never the text of an answer.
   */
  choices: readonly string[];
  /** The decision registered, on the supervision terminal only. */
  choice?: string;
}

/** The countdown of a timed level, sent when the shown second changes. */
export interface MissionClockData {
  remainingMs: number;
  /** At or below the first critical-time alert. */
  critical: boolean;
}

/** A full-screen video the Game scene plays before the level starts. */
export interface CutsceneData {
  /** Path the browser loads the video from. */
  src: string;
  /** The game's audio is muted, so the video plays without sound. */
  muted: boolean;
  /** Tells the player the game is free. Only the game's intro video does. */
  showFreeLabel?: boolean;
}

export interface GameEventMap {
  "game:ready": { userId: string };
  "game:started": undefined;
  "game:ended": undefined;
  /** The loading screen went away, so the player sees the level now. */
  "loading:hidden": undefined;
  /** The level loaded. Every level but the office is a phase. */
  "level:started": { levelId: string; isPhase: boolean };
  /** The pause menu confirmed going back to the office. */
  "pause:leave-level": undefined;
  /** A full-screen video is ready behind the loading screen. */
  "cutscene:open": CutsceneData;
  /** The loading screen is gone, so the video starts. */
  "cutscene:play": undefined;
  /** The video ended, was skipped or failed to load. */
  "cutscene:complete": undefined;
  "game:pause-requested": GamePauseData;
  "game:resume-requested": GameResumeData;
  "player:stars-changed": StarsChangedData;
  "quest:progress-changed": QuestProgressData;
  "quest:mission-status-changed": {
    missionId: string;
    status: "accepted" | "completed" | "failed";
  };
  "collectible:item-collected": ItemCollectedData;
  "collectible:collectibles-sync": CollectiblesSyncData;
  "ui:toast-show": ToastShowData;
  "ui:sound-badge-unlock": undefined;
  "ui:sound-level-complete": undefined;
  "dialogue:show": DialogueShowData;
  "dialogue:confirm": DialogueConfirmData;
  "dialogue:dismissed": { callbackId: string };
  "dialogue:completed": DialogueCompletedData;
  "dialogue:dequeue-started": undefined;
  "dialogue:queue-cleared": undefined;
  "dialogue:camera-sync": DialogueCameraSyncData;
  "canvas:viewport-changed": CanvasViewportData;
  "badge:unlocked": BadgeUnlockedData;
  "progression:updated": UserProgressState;
  "intro:start": { levelId: string; config: IntroConfig };
  "intro:complete": { levelId: string };
  "intro:rollout-start": { levelId: string };
  "star-animation-complete": undefined;
  "tutorial:shown": { tutorialId: string };
  "tutorial:dismissed": { tutorialId: string };
  "repair:open": RepairEventData;
  "repair:close": RepairEventData;
  "repair:attempt": RepairAttemptData;
  "repair:fail": RepairEventData;
  "repair:complete": RepairEventData;
  "level-transition:open": LevelTransitionEventData;
  "level-transition:close": LevelTransitionEventData;
  "level-transition:confirm": LevelTransitionEventData;
  "level-result:open": LevelResult;
  "level-result:confirm": undefined;
  /** The credits closed, by ESC or at the end of the crawl. */
  "credits:close": undefined;
  /** Null when the level has no clock. */
  "mission-clock:changed": MissionClockData | null;
  "game-over:open": undefined;
  "game-over:retry": undefined;
  "backpack:changed": BackpackState;
  "backpack:open": undefined;
  /** The player clicked the backpack on the HUD. The game opens it if it can. */
  "backpack:open-requested": undefined;
  "backpack:close": undefined;
  /** The player dropped this block from the open backpack. */
  "backpack:drop": { blockId: string };
  /** The tutorial on picking up and dropping blocks opened. */
  "backpack-tutorial:open": undefined;
  /** The player clicked the tutorial button on the HUD. The game opens it if it can. */
  "backpack-tutorial:open-requested": undefined;
  /** The player closed the backpack tutorial. */
  "backpack-tutorial:close": undefined;
  /** Null on a level without AI tokens. */
  "ai-tokens:changed": AiTokensData | null;
  /** Null when the elevator up from Marli's floor asks for nothing more. */
  "ai-tokens:shortfall": AiTokenShortfallData | null;
  /** Null on a level without floors. */
  "player:floor-changed": PlayerFloorData | null;
  /** Null while no boss fights. */
  "boss:health-changed": BossHealthData | null;
}
