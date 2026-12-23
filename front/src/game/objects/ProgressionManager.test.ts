import { ProgressionEvents } from "../constants/ProgressionEvents";
import type { UserProgressState } from "../types/ProgressionTypes";
import { ProgressionManager } from "./ProgressionManager";

describe("ProgressionManager", () => {
  let manager: ProgressionManager;

  const DEFAULT_STATE: UserProgressState = {
    currentLevel: 1,
    totalStars: 0,
    completedLevels: {},
    clues: {},
    aiTokens: {},
    allAiTokensLevels: [],
    debriefingsHeard: [],
    gameFinished: false,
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
        totalStars: 42,
        completedLevels: {
          "level-1": {
            completedAt: "2024-01-01",
            score: 100,
            stars: 3,
          },
        },
        clues: {
          "clue-1": { unlockedAt: "2024-01-01", levelId: "level-1" },
        },
        aiTokens: {
          "level-1": {
            version: 1,
            balance: 3,
            collected: 6,
            spent: 3,
            completedAt: "2024-01-01",
          },
        },
        allAiTokensLevels: ["level-1"],
        debriefingsHeard: ["level-1"],
        gameFinished: true,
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
        totalStars: 10,
        completedLevels: {},
        clues: {},
        aiTokens: {},
        allAiTokensLevels: [],
        debriefingsHeard: [],
        gameFinished: false,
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
        totalStars: 10,
        completedLevels: {
          "level-1": {
            completedAt: "2024-01-01",
            score: 100,
            stars: 3,
          },
        },
        clues: { "clue-1": { unlockedAt: "2024-01-01", levelId: "level-1" } },
      });

      const state = manager.getState();
      state.currentLevel = 99;
      state.totalStars = 999;
      state.completedLevels["new-level"] = {
        completedAt: "x",
        score: 0,
        stars: 0,
      };
      state.clues["new-clue"] = { unlockedAt: "x", levelId: "x" };

      const fresh = manager.getState();
      expect(fresh.currentLevel).toBe(2);
      expect(fresh.totalStars).toBe(10);
      expect(fresh.completedLevels["new-level"]).toBeUndefined();
      expect(fresh.clues["new-clue"]).toBeUndefined();
    });
  });

  describe("recordLevelCompleted", () => {
    it("stores new completed level record when none exists", () => {
      manager.recordLevelCompleted("level-1", 1, 3, 100, "2024-01-01");
      const state = manager.getState();
      expect(state.completedLevels["level-1"]).toEqual({
        completedAt: "2024-01-01",
        score: 100,
        stars: 3,
      });
    });

    it("upserts best score when existing record has lower values", () => {
      manager.recordLevelCompleted("level-1", 1, 1, 50, "2024-01-01");
      manager.recordLevelCompleted("level-1", 1, 3, 100, "2024-01-02");
      const state = manager.getState();
      expect(state.completedLevels["level-1"]).toEqual({
        completedAt: "2024-01-02",
        score: 100,
        stars: 3,
      });
    });

    it("computes delta stars correctly", () => {
      manager.recordLevelCompleted("level-1", 1, 1, 50, "2024-01-01");
      expect(manager.getState().totalStars).toBe(1);
      manager.recordLevelCompleted("level-1", 1, 3, 100, "2024-01-02");
      expect(manager.getState().totalStars).toBe(3);
    });

    it("does not mutate state when existing record has higher values", () => {
      manager.recordLevelCompleted("level-1", 1, 3, 100, "2024-01-02");
      const stateBefore = manager.getState();
      manager.recordLevelCompleted("level-1", 1, 1, 50, "2024-01-01");
      expect(manager.getState()).toEqual(stateBefore);
    });

    it("advances currentLevel to levelNumber + 1", () => {
      manager.recordLevelCompleted("level-5", 5, 3, 100, "2024-01-01");
      expect(manager.getState().currentLevel).toBe(6);
    });

    it("does not regress currentLevel", () => {
      manager.recordLevelCompleted("level-10", 10, 3, 100, "2024-01-01");
      expect(manager.getState().currentLevel).toBe(11);
      manager.recordLevelCompleted("level-1", 1, 1, 50, "2024-01-01");
      expect(manager.getState().currentLevel).toBe(11);
    });

    it("emits PROGRESSION_UPDATED event", () => {
      manager.recordLevelCompleted("level-1", 1, 3, 100, "2024-01-01");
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

  describe("recordAiTokens", () => {
    it("saves the balance a level ended with", () => {
      manager.recordAiTokens("level-1", { collected: 6, spent: 3 }, "t1");
      expect(manager.getState().aiTokens?.["level-1"]).toEqual({
        version: 1,
        balance: 3,
        collected: 6,
        spent: 3,
        completedAt: "t1",
      });
      expect(manager.aiTokenBalance("level-1")).toBe(3);
    });

    it("keeps the best run on a replay", () => {
      manager.recordAiTokens("level-1", { collected: 6, spent: 3 }, "t1");
      manager.recordAiTokens("level-1", { collected: 4, spent: 3 }, "t2");
      expect(manager.aiTokenBalance("level-1")).toBe(3);
      manager.recordAiTokens("level-1", { collected: 6, spent: 1 }, "t3");
      expect(manager.getState().aiTokens?.["level-1"]?.completedAt).toBe("t3");
      expect(manager.aiTokenBalance("level-1")).toBe(5);
    });

    it("emits PROGRESSION_UPDATED event", () => {
      manager.recordAiTokens("level-1", { collected: 2, spent: 0 }, "t1");
      expect(manager.emit).toHaveBeenCalledWith(
        ProgressionEvents.PROGRESSION_UPDATED,
        manager.getState(),
      );
    });

    it("gives 0 for a level with no record", () => {
      expect(manager.aiTokenBalance("level-1")).toBe(0);
    });
  });

  describe("hydrate with AI tokens", () => {
    it("drops records of another version or with bad counts", () => {
      manager.hydrate({
        ...DEFAULT_STATE,
        aiTokens: {
          good: {
            version: 1,
            balance: 2,
            collected: 2,
            spent: 0,
            completedAt: "t",
          },
          future: {
            version: 2,
            balance: 9,
            collected: 9,
            spent: 0,
            completedAt: "t",
          },
          negative: {
            version: 1,
            balance: -1,
            collected: 0,
            spent: 1,
            completedAt: "t",
          },
        } as unknown as UserProgressState["aiTokens"],
      });
      expect(Object.keys(manager.getState().aiTokens ?? {})).toEqual(["good"]);
    });
  });

  describe("recordAllAiTokensCollected", () => {
    it("marks each level once", () => {
      manager.recordAllAiTokensCollected("level_01");
      manager.recordAllAiTokensCollected("level_01");
      manager.recordAllAiTokensCollected("level_02");
      expect(manager.allAiTokensLevels()).toEqual(["level_01", "level_02"]);
      expect(manager.getState().allAiTokensLevels).toEqual([
        "level_01",
        "level_02",
      ]);
    });

    it("emits PROGRESSION_UPDATED only for a new level", () => {
      manager.recordAllAiTokensCollected("level_01");
      manager.recordAllAiTokensCollected("level_01");
      expect(manager.emit).toHaveBeenCalledTimes(1);
      expect(manager.emit).toHaveBeenCalledWith(
        ProgressionEvents.PROGRESSION_UPDATED,
        manager.getState(),
      );
    });

    it("keeps the levels a save brings, without repeats or non-strings", () => {
      manager.hydrate({
        ...DEFAULT_STATE,
        allAiTokensLevels: ["level_01", "level_01", 7] as unknown as string[],
      });
      expect(manager.allAiTokensLevels()).toEqual(["level_01"]);
    });

    it("starts empty from a save without the field", () => {
      manager.hydrate({ ...DEFAULT_STATE, allAiTokensLevels: undefined });
      expect(manager.allAiTokensLevels()).toEqual([]);
    });
  });

  describe("debriefings heard", () => {
    it("starts with none", () => {
      expect(manager.hasHeardDebriefing("level_01")).toBe(false);
    });

    it("counts the completed levels as heard for a save without the record", () => {
      manager.hydrate({
        currentLevel: 2,
        totalStars: 3,
        completedLevels: {
          level_01: { completedAt: "t", score: 100, stars: 3 },
        },
        clues: {},
      });
      expect(manager.hasHeardDebriefing("level_01")).toBe(true);
      expect(manager.hasHeardDebriefing("level_02")).toBe(false);
    });

    it("keeps the record a save brings over its completed levels", () => {
      manager.hydrate({
        currentLevel: 2,
        totalStars: 3,
        completedLevels: {
          level_01: { completedAt: "t", score: 100, stars: 3 },
        },
        clues: {},
        debriefingsHeard: [],
      });
      expect(manager.hasHeardDebriefing("level_01")).toBe(false);
    });

    it("marks a level once and keeps the mark", () => {
      manager.markDebriefingHeard("level_02");
      manager.markDebriefingHeard("level_02");
      expect(manager.hasHeardDebriefing("level_02")).toBe(true);
      expect(manager.getState().debriefingsHeard).toEqual(["level_02"]);
    });

    it("emits PROGRESSION_UPDATED when a level is marked", () => {
      manager.markDebriefingHeard("level_02");
      expect(manager.emit).toHaveBeenCalledWith(
        ProgressionEvents.PROGRESSION_UPDATED,
        manager.getState(),
      );
    });
  });

  describe("game finished", () => {
    it("starts unfinished", () => {
      expect(manager.isGameFinished()).toBe(false);
    });

    it("is set by markGameFinished and keeps the mark", () => {
      manager.markGameFinished();
      manager.markGameFinished();
      expect(manager.isGameFinished()).toBe(true);
      expect(manager.getState().gameFinished).toBe(true);
    });

    it("keeps the mark a save brings", () => {
      manager.hydrate({ ...DEFAULT_STATE, gameFinished: true });
      expect(manager.isGameFinished()).toBe(true);
    });

    it("treats a save without the field as unfinished", () => {
      manager.hydrate({} as UserProgressState);
      expect(manager.isGameFinished()).toBe(false);
    });

    it("emits PROGRESSION_UPDATED when the mark is set", () => {
      manager.markGameFinished();
      expect(manager.emit).toHaveBeenCalledWith(
        ProgressionEvents.PROGRESSION_UPDATED,
        manager.getState(),
      );
    });
  });
});
