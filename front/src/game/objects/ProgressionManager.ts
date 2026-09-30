import * as Phaser from "phaser";
import { ProgressionEvents } from "../constants/ProgressionEvents";
import type {
  CompletedLevelRecord,
  UserProgressState,
} from "../types/ProgressionTypes";

const DEFAULT_STATE: UserProgressState = {
  currentLevel: 1,
  completedLevels: {},
  clues: {},
};

export class ProgressionManager extends Phaser.Events.EventEmitter {
  private state: UserProgressState;

  constructor() {
    super();
    this.state = {
      ...DEFAULT_STATE,
      completedLevels: {},
      clues: {},
    };
  }

  hydrate(snapshot: UserProgressState): void {
    this.state = {
      currentLevel: snapshot.currentLevel ?? 1,
      completedLevels: { ...(snapshot.completedLevels ?? {}) },
      clues: { ...(snapshot.clues ?? {}) },
    };
    this.emit(ProgressionEvents.PROGRESSION_UPDATED, this.getState());
  }

  recordLevelCompleted(
    levelId: string,
    levelNumber: number,
    completedAt: string,
  ): void {
    if (!this.state.completedLevels[levelId]) {
      const record: CompletedLevelRecord = { completedAt };
      this.state.completedLevels[levelId] = record;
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

  getState(): UserProgressState {
    return {
      currentLevel: this.state.currentLevel,
      completedLevels: { ...this.state.completedLevels },
      clues: { ...this.state.clues },
    };
  }
}
