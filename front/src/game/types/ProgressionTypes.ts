export interface CompletedLevelRecord {
  completedAt: string;
}

export interface ClueRecord {
  unlockedAt?: string;
  usedAt?: string;
  levelId?: string | null;
}

export interface UserProgressState {
  currentLevel: number;
  completedLevels: Record<string, CompletedLevelRecord>;
  clues: Record<string, ClueRecord>;
}
