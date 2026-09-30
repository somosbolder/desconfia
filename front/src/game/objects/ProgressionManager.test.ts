import { ProgressionEvents } from "../constants/ProgressionEvents";
import type { UserProgressState } from "../types/ProgressionTypes";
import { ProgressionManager } from "./ProgressionManager";

describe("ProgressionManager", () => {
  let manager: ProgressionManager;

  const DEFAULT_STATE: UserProgressState = {
    currentLevel: 1,
    completedLevels: {},
    clues: {},
  };

  beforeEach(() => {
    manager = new ProgressionManager();
  });

  describe("constructor", () => {
    it("initializes with default state", () => {
      expect(manager.getState()).toEqual(DEFAULT_STATE);
    });
  });

  describe("hydrate", () => {
    it("replaces state from complete snapshot", () => {
      const snapshot: UserProgressState = {
        currentLevel: 3,
        completedLevels: {
          "level-1": {
            completedAt: "2024-01-01",
          },
        },
        clues: {
          "clue-1": { unlockedAt: "2024-01-01", levelId: "level-1" },
        },
      };
      manager.hydrate(snapshot);
      expect(manager.getState()).toEqual(snapshot);
    });

    it("applies defaults when snapshot has missing fields", () => {
      const snapshot = {} as UserProgressState;
      manager.hydrate(snapshot);
      expect(manager.getState()).toEqual(DEFAULT_STATE);
    });

    it("emits PROGRESSION_UPDATED with full state", () => {
      const snapshot: UserProgressState = {
        currentLevel: 2,
        completedLevels: {},
        clues: {},
      };
      manager.hydrate(snapshot);
      expect(manager.emit).toHaveBeenCalledWith(
        ProgressionEvents.PROGRESSION_UPDATED,
        snapshot,
      );
    });
  });

  describe("getState", () => {
    it("returns a defensive copy", () => {
      manager.hydrate({
        currentLevel: 2,
        completedLevels: {
          "level-1": {
            completedAt: "2024-01-01",
          },
        },
        clues: { "clue-1": { unlockedAt: "2024-01-01", levelId: "level-1" } },
      });

      const state = manager.getState();
      state.currentLevel = 99;
      state.completedLevels["new-level"] = { completedAt: "x" };
      state.clues["new-clue"] = { unlockedAt: "x", levelId: "x" };

      const fresh = manager.getState();
      expect(fresh.currentLevel).toBe(2);
      expect(fresh.completedLevels["new-level"]).toBeUndefined();
      expect(fresh.clues["new-clue"]).toBeUndefined();
    });
  });

  describe("recordLevelCompleted", () => {
    it("stores new completed level record when none exists", () => {
      manager.recordLevelCompleted("level-1", 1, "2024-01-01");
      const state = manager.getState();
      expect(state.completedLevels["level-1"]).toEqual({
        completedAt: "2024-01-01",
      });
    });

    it("keeps the first completion date when the level is completed again", () => {
      manager.recordLevelCompleted("level-1", 1, "2024-01-01");
      manager.recordLevelCompleted("level-1", 1, "2024-01-02");
      expect(manager.getState().completedLevels["level-1"]).toEqual({
        completedAt: "2024-01-01",
      });
    });

    it("advances currentLevel to levelNumber + 1", () => {
      manager.recordLevelCompleted("level-5", 5, "2024-01-01");
      expect(manager.getState().currentLevel).toBe(6);
    });

    it("does not regress currentLevel", () => {
      manager.recordLevelCompleted("level-10", 10, "2024-01-01");
      expect(manager.getState().currentLevel).toBe(11);
      manager.recordLevelCompleted("level-1", 1, "2024-01-01");
      expect(manager.getState().currentLevel).toBe(11);
    });

    it("emits PROGRESSION_UPDATED event", () => {
      manager.recordLevelCompleted("level-1", 1, "2024-01-01");
      expect(manager.emit).toHaveBeenCalledWith(
        ProgressionEvents.PROGRESSION_UPDATED,
        manager.getState(),
      );
    });
  });

  describe("recordClueUnlocked", () => {
    it("stores clue with unlockedAt and levelId", () => {
      manager.recordClueUnlocked("clue-1", "level-1");
      const state = manager.getState();
      expect(state.clues["clue-1"]).toBeDefined();
      expect(state.clues["clue-1"]?.levelId).toBe("level-1");
      expect(state.clues["clue-1"]?.unlockedAt).toBeDefined();
    });

    it("emits PROGRESSION_UPDATED event", () => {
      manager.recordClueUnlocked("clue-1", "level-1");
      expect(manager.emit).toHaveBeenCalledWith(
        ProgressionEvents.PROGRESSION_UPDATED,
        manager.getState(),
      );
    });
  });
});
