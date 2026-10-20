import { ScoreManager } from "./ScoreManager";

describe("ScoreManager", () => {
  let manager: ScoreManager;

  beforeEach(() => {
    manager = new ScoreManager({ levelId: "level_01" });
  });

  describe("constructor", () => {
    it("initializes with correct default values", () => {
      const payload = manager.getPayload();
      expect(payload.levelId).toBe("level_01");
      expect(payload.totalQuarters).toBe(0);
      expect(payload.totalStars).toBe(0);
      expect(payload.rating).toBe("mínimo");
      expect(payload.floors).toHaveLength(4);
    });

    it("initializes floors with quartersEarned = 0 (incomplete)", () => {
      const payload = manager.getPayload();
      payload.floors.forEach((floor) => {
        expect(floor.quartersEarned).toBe(0);
        expect(floor.completedAt).toBeNull();
      });
    });
  });

  describe("getMaxStars", () => {
    it("returns 3.75 for the default 3 floors (15 quarters max)", () => {
      expect(manager.getMaxStars()).toBe(3.75);
    });

    it("counts 5 quarters per floor", () => {
      const oneFloor = new ScoreManager({
        levelId: "level_01",
        floorsTotal: 1,
      });
      expect(oneFloor.getMaxStars()).toBe(1.25);
    });

    it("counts 3 quarters per floor with only a repair", () => {
      const withSupervision = new ScoreManager({
        levelId: "level_01",
        floorsTotal: 2,
        repairOnlyFloorsTotal: 1,
      });
      expect(withSupervision.getMaxStars()).toBe(3.25);
    });
  });

  describe("floor scoring", () => {
    it("0 errors = 2 quarters", () => {
      manager.completeFloor(0);
      const payload = manager.getPayload();
      expect(payload.floors[0].quartersEarned).toBe(2);
      expect(payload.floors[0].errors).toBe(0);
    });

    it("1 error = 1 quarter", () => {
      manager.recordFloorError(0);
      manager.completeFloor(0);
      const payload = manager.getPayload();
      expect(payload.floors[0].quartersEarned).toBe(1);
      expect(payload.floors[0].errors).toBe(1);
    });

    it("multiple errors = 1 quarter", () => {
      manager.recordFloorError(0);
      manager.recordFloorError(0);
      manager.recordFloorError(0);
      manager.completeFloor(0);
      const payload = manager.getPayload();
      expect(payload.floors[0].quartersEarned).toBe(1);
      expect(payload.floors[0].errors).toBe(3);
    });

    it("max floor quarters = 6 (3 floors x 2)", () => {
      manager.completeFloor(0);
      manager.completeFloor(1);
      manager.completeFloor(2);
      const payload = manager.getPayload();
      expect(payload.totalQuarters).toBe(6);
      expect(payload.totalStars).toBe(1.5);
    });

    it("does not double-complete floors", () => {
      manager.completeFloor(0);
      manager.completeFloor(0);
      const payload = manager.getPayload();
      expect(payload.floors[0].completedAt).not.toBeNull();
      expect(payload.totalQuarters).toBe(2);
    });

    it("ignores errors after floor completion", () => {
      manager.completeFloor(0);
      manager.recordFloorError(0);
      const payload = manager.getPayload();
      expect(payload.floors[0].errors).toBe(0);
    });
  });

  describe("repair scoring", () => {
    it("0 wrong validations = 3 quarters", () => {
      manager.completeRepair(0, 0);
      const floor = manager.getPayload().floors[0];
      expect(floor.repairQuarters).toBe(3);
      expect(floor.repairCompletedAt).not.toBeNull();
    });

    it("1 wrong validation = 2 quarters", () => {
      manager.completeRepair(0, 1);
      expect(manager.getPayload().floors[0].repairQuarters).toBe(2);
    });

    it("2 or more wrong validations = 1 quarter", () => {
      manager.completeRepair(0, 2);
      manager.completeRepair(1, 5);
      const { floors } = manager.getPayload();
      expect(floors[0].repairQuarters).toBe(1);
      expect(floors[1].repairQuarters).toBe(1);
    });

    it("does not double-complete a repair", () => {
      manager.completeRepair(0, 0);
      manager.completeRepair(0, 3);
      const floor = manager.getPayload().floors[0];
      expect(floor.repairQuarters).toBe(3);
      expect(floor.repairErrors).toBe(0);
    });

    it("keeps the floor challenge and the repair apart", () => {
      manager.recordFloorError(0);
      manager.completeFloor(0);
      manager.completeRepair(0, 0);
      const payload = manager.getPayload();
      expect(payload.floors[0].quartersEarned).toBe(1);
      expect(payload.floors[0].repairQuarters).toBe(3);
      expect(payload.totalQuarters).toBe(4);
      expect(payload.totalStars).toBe(1);
    });
  });

  describe("total scoring", () => {
    it("sums the floors", () => {
      manager.completeFloor(0);
      manager.recordFloorError(1);
      manager.completeFloor(1);
      manager.completeFloor(2);

      const payload = manager.getPayload();
      expect(payload.totalQuarters).toBe(2 + 1 + 2);
      expect(payload.totalStars).toBe(1.25);
    });
  });

  describe("rating thresholds", () => {
    // One floor: 5 quarters max.
    let floor: ScoreManager;

    beforeEach(() => {
      floor = new ScoreManager({ levelId: "level_01", floorsTotal: 1 });
    });

    it("mínimo: < 40% of the max quarters", () => {
      floor.recordFloorError(0);
      floor.completeFloor(0);
      const payload = floor.getPayload();
      expect(payload.totalQuarters).toBe(1);
      expect(payload.rating).toBe("mínimo");
    });

    it("regular: >= 40% of the max quarters", () => {
      floor.completeFloor(0);
      const payload = floor.getPayload();
      expect(payload.totalQuarters).toBe(2);
      expect(payload.rating).toBe("regular");
    });

    it("bom: >= 60% of the max quarters", () => {
      floor.recordFloorError(0);
      floor.completeFloor(0);
      floor.completeRepair(0, 1);
      const payload = floor.getPayload();
      expect(payload.totalQuarters).toBe(3);
      expect(payload.rating).toBe("bom");
    });

    it("ótimo: >= 80% of the max quarters", () => {
      floor.completeFloor(0);
      floor.completeRepair(0, 1);
      const payload = floor.getPayload();
      expect(payload.totalQuarters).toBe(4);
      expect(payload.rating).toBe("ótimo");
    });

    it("perfeito: all the max quarters", () => {
      floor.completeFloor(0);
      floor.completeRepair(0, 0);
      const payload = floor.getPayload();
      expect(payload.totalQuarters).toBe(5);
      expect(payload.rating).toBe("perfeito");
    });
  });

  describe("events", () => {
    it("records events in order", () => {
      manager.recordFloorError(0);
      manager.completeFloor(0);
      manager.completeRepair(0, 0);

      const payload = manager.getPayload();
      expect(payload.events.map((e) => e.type)).toEqual([
        "level-started",
        "floor-error",
        "floor-completed",
        "repair-completed",
      ]);
    });
  });

  describe("edge cases", () => {
    it("prevents negative total quarters", () => {
      const payload = manager.getPayload();
      expect(payload.totalQuarters).toBeGreaterThanOrEqual(0);
    });
  });
});
