export enum GameEventType {
  GAME_STARTED = "game.started",
  GAME_PAUSED = "game.paused",
  GAME_RESUMED = "game.resumed",
  SESSION_END = "session.end",

  LEVEL_STARTED = "level.started",
  LEVEL_COMPLETED = "level.completed",
  LEVEL_FAILED = "level.failed",
  LEVEL_RESTARTED = "level.restarted",

  STAR_COLLECTED = "star.collected",
  CLUE_USED = "clue.used",
  CLUE_UNLOCKED = "clue.unlocked",
  PROGRESSION_UPDATED = "progression.updated",

  // Provisional names until the Phase 1 event list (#35) is defined.
  REPAIR_STARTED = "repair.started",
  REPAIR_ATTEMPTED = "repair.attempted",
  REPAIR_COMPLETED = "repair.completed",
  CLUE_OPENED = "clue.opened",
  FLOOR_PUZZLE_ATTEMPTED = "floor_puzzle.attempted",
  FLOOR_PUZZLE_COMPLETED = "floor_puzzle.completed",
  SUPERVISION_SUBMITTED = "supervision.submitted",

  BADGE_EARNED = "badge.earned",
  BADGE_VIEWED = "badge.viewed",

  EVENT_LOGGED = "event.logged",
}

export interface LevelEventMetadata {
  levelId: string;
  levelNumber?: number;
  score?: number;
  stars?: number;
  timeSpentMs?: number;
  attempts?: number;
}
