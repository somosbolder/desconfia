export interface CompletedLevelRecord {
  completedAt: string;
  score: number;
  stars: number;
}

export interface ClueRecord {
  unlockedAt?: string;
  usedAt?: string;
  levelId?: string | null;
}

/** The version of `AiTokenLevelRecord`. A future API reads it to migrate. */
export const AI_TOKEN_PROGRESS_VERSION = 1;

/**
 * The AI tokens a level ended with, from its best run. The next level in the
 * story starts with `balance`. Tokens stay apart from stars and badges.
 */
export interface AiTokenLevelRecord {
  version: typeof AI_TOKEN_PROGRESS_VERSION;
  /** Tokens left at the end: collected less spent. */
  balance: number;
  /** Tokens held during that run, the carried ones included. */
  collected: number;
  /** Tokens Sof-IA spent during that run. */
  spent: number;
  completedAt: string;
}

export interface UserProgressState {
  currentLevel: number;
  totalStars: number;
  completedLevels: Record<string, CompletedLevelRecord>;
  clues: Record<string, ClueRecord>;
  /** By level id. Older saves have none. */
  aiTokens?: Record<string, AiTokenLevelRecord>;
  /**
   * Levels the player completed after picking up every AI token of the
   * level's map in that run. Older saves have none.
   */
  allAiTokensLevels?: string[];
  /**
   * Levels whose office debriefing Rodrigo has started, one call per level.
   * Older saves have none, so they start from the levels completed.
   */
  debriefingsHeard?: string[];
  /**
   * Set when Rodrigo's debriefing of the story's last level is heard. The
   * computer then always offers the level choice. Older saves have none.
   */
  gameFinished?: boolean;
}
