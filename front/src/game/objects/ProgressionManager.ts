import * as Phaser from "phaser";
import { ProgressionEvents } from "../constants/ProgressionEvents";
import {
  AI_TOKEN_PROGRESS_VERSION,
  type AiTokenLevelRecord,
  type CompletedLevelRecord,
  type UserProgressState,
} from "../types/ProgressionTypes";

type ProgressState = UserProgressState & {
  aiTokens: Record<string, AiTokenLevelRecord>;
  allAiTokensLevels: string[];
  debriefingsHeard: string[];
  gameFinished: boolean;
};

const DEFAULT_STATE: ProgressState = {
  currentLevel: 1,
  totalStars: 0,
  completedLevels: {},
  clues: {},
  aiTokens: {},
  allAiTokensLevels: [],
  debriefingsHeard: [],
  gameFinished: false,
};

/** A whole count of tokens, never below zero. */
function isTokenCount(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 0;
}

/** Whether a saved record follows the current contract. */
function isAiTokenRecord(record: unknown): record is AiTokenLevelRecord {
  if (!record || typeof record !== "object") return false;
  const entry = record as Partial<AiTokenLevelRecord>;
  return (
    entry.version === AI_TOKEN_PROGRESS_VERSION &&
    isTokenCount(entry.balance) &&
    isTokenCount(entry.collected) &&
    isTokenCount(entry.spent) &&
    typeof entry.completedAt === "string"
  );
}

/** The saved level ids, without anything that is not a string. */
function validLevelIds(saved: unknown): string[] {
  if (!Array.isArray(saved)) return [];
  return [...new Set(saved.filter((id) => typeof id === "string"))];
}

/** The saved records that follow the current contract. Others are dropped. */
function validAiTokens(
  saved: UserProgressState["aiTokens"],
): Record<string, AiTokenLevelRecord> {
  return Object.fromEntries(
    Object.entries(saved ?? {}).filter(([, record]) => isAiTokenRecord(record)),
  );
}

export class ProgressionManager extends Phaser.Events.EventEmitter {
  private state: ProgressState;

  constructor() {
    super();
    this.state = {
      ...DEFAULT_STATE,
      completedLevels: {},
      clues: {},
      aiTokens: {},
      allAiTokensLevels: [],
      debriefingsHeard: [],
    };
  }

  hydrate(snapshot: UserProgressState): void {
    this.state = {
      currentLevel: snapshot.currentLevel ?? 1,
      totalStars: snapshot.totalStars ?? 0,
      completedLevels: { ...(snapshot.completedLevels ?? {}) },
      clues: { ...(snapshot.clues ?? {}) },
      aiTokens: validAiTokens(snapshot.aiTokens),
      allAiTokensLevels: validLevelIds(snapshot.allAiTokensLevels),
      // A save from before the record counts its completed levels as heard:
      // their calls played when those levels were finished.
      debriefingsHeard: Array.isArray(snapshot.debriefingsHeard)
        ? validLevelIds(snapshot.debriefingsHeard)
        : Object.keys(snapshot.completedLevels ?? {}),
      gameFinished: snapshot.gameFinished === true,
    };
    this.emit(ProgressionEvents.PROGRESSION_UPDATED, this.getState());
  }

  recordLevelCompleted(
    levelId: string,
    levelNumber: number,
    stars: number,
    score: number,
    completedAt: string,
  ): void {
    const existing = this.state.completedLevels[levelId];
    const previousStars = existing?.stars ?? 0;
    const previousScore = existing?.score ?? 0;

    const newStars = Math.max(previousStars, stars);
    const newScore = Math.max(previousScore, score);

    if (!existing || newStars > previousStars || newScore > previousScore) {
      const record: CompletedLevelRecord = {
        completedAt,
        score: newScore,
        stars: newStars,
      };
      this.state.completedLevels[levelId] = record;

      if (newStars > previousStars) {
        this.state.totalStars += newStars - previousStars;
      }
    }

    this.state.currentLevel = Math.max(
      this.state.currentLevel,
      levelNumber + 1,
    );

    this.emit(ProgressionEvents.PROGRESSION_UPDATED, this.getState());
  }

  recordClueUnlocked(clueId: string, levelId: string): void {
    const existing = this.state.clues[clueId];
    this.state.clues[clueId] = {
      ...(existing ?? {}),
      unlockedAt: new Date().toISOString(),
      levelId,
    };
    this.emit(ProgressionEvents.PROGRESSION_UPDATED, this.getState());
  }

  /**
   * Saves the AI tokens a level ended with. A replay replaces the record
   * only when it ends with more tokens, as stars and score do.
   */
  recordAiTokens(
    levelId: string,
    tokens: { collected: number; spent: number },
    completedAt: string,
  ): void {
    const balance = Math.max(0, tokens.collected - tokens.spent);
    const existing = this.state.aiTokens[levelId];
    if (existing && existing.balance >= balance) return;

    this.state.aiTokens[levelId] = {
      version: AI_TOKEN_PROGRESS_VERSION,
      balance,
      collected: tokens.collected,
      spent: tokens.spent,
      completedAt,
    };
    this.emit(ProgressionEvents.PROGRESSION_UPDATED, this.getState());
  }

  /**
   * Marks `levelId` as completed after picking up every AI token of its
   * map. A replay that misses a token keeps the mark.
   */
  recordAllAiTokensCollected(levelId: string): void {
    if (this.state.allAiTokensLevels.includes(levelId)) return;
    this.state.allAiTokensLevels.push(levelId);
    this.emit(ProgressionEvents.PROGRESSION_UPDATED, this.getState());
  }

  /** Levels completed after picking up every AI token of the map. */
  allAiTokensLevels(): string[] {
    return [...this.state.allAiTokensLevels];
  }

  /** The AI tokens `levelId` ended with in its best run, or 0. */
  aiTokenBalance(levelId: string): number {
    return this.state.aiTokens[levelId]?.balance ?? 0;
  }

  /** Whether Rodrigo's debriefing for `levelId` has started in any run. */
  hasHeardDebriefing(levelId: string): boolean {
    return this.state.debriefingsHeard.includes(levelId);
  }

  /**
   * Marks Rodrigo's debriefing for `levelId` as started, and keeps the mark.
   * A call skipped with ESC counts as heard.
   */
  markDebriefingHeard(levelId: string): void {
    if (this.state.debriefingsHeard.includes(levelId)) return;
    this.state.debriefingsHeard.push(levelId);
    this.emit(ProgressionEvents.PROGRESSION_UPDATED, this.getState());
  }

  /** Whether the story's last debriefing has been heard, in any run. */
  isGameFinished(): boolean {
    return this.state.gameFinished;
  }

  /** Marks the game as finished. The mark is kept, so it is set once. */
  markGameFinished(): void {
    if (this.state.gameFinished) return;
    this.state.gameFinished = true;
    this.emit(ProgressionEvents.PROGRESSION_UPDATED, this.getState());
  }

  getState(): UserProgressState {
    return {
      currentLevel: this.state.currentLevel,
      totalStars: this.state.totalStars,
      completedLevels: { ...this.state.completedLevels },
      clues: { ...this.state.clues },
      aiTokens: { ...this.state.aiTokens },
      allAiTokensLevels: [...this.state.allAiTokensLevels],
      debriefingsHeard: [...this.state.debriefingsHeard],
      gameFinished: this.state.gameFinished,
    };
  }
}
