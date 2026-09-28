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

export interface UserProgressState {
  currentLevel: number;
  totalStars: number;
  completedLevels: Record<string, CompletedLevelRecord>;
  clues: Record<string, ClueRecord>;
}
