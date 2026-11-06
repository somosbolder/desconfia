import { type FloorRubric, ScoreManager } from "./ScoreManager";

// Same weights as the level_01 floor JSONs: 20 quarters, 100 points.
const LEVEL_01: FloorRubric[] = [
  {
    floorIndex: 0,
    name: "Pedido à IA",
    description: "Pedido",
    challengeQuarters: 2,
    repairQuarters: 2,
  },
  {
    floorIndex: 1,
    name: "Uso das fontes",
    description: "Fontes",
    challengeQuarters: 2,
    repairQuarters: 3,
  },
  {
    floorIndex: 2,
    name: "Conferência da resposta",
    description: "Conferência",
    challengeQuarters: 2,
    repairQuarters: 5,
  },
  {
    floorIndex: 3,
    name: "Decisão final",
    description: "Decisão",
    challengeQuarters: 0,
    repairQuarters: 4,
  },
];

function completeWithoutErrors(manager: ScoreManager) {
  for (const { floorIndex } of LEVEL_01) {
    manager.completeFloor(floorIndex);
    manager.completeRepair(floorIndex, 0);
  }
}

describe("ScoreManager", () => {
  let manager: ScoreManager;

  beforeEach(() => {
    manager = new ScoreManager({ levelId: "level_01", floors: LEVEL_01 });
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

    it("orders the floors by index", () => {
      const reversed = new ScoreManager({
        levelId: "level_01",
        floors: [...LEVEL_01].reverse(),
      });
      expect(reversed.getPayload().floors.map((f) => f.floorIndex)).toEqual([
        0, 1, 2, 3,
      ]);
    });
  });

  describe("getMaxStars", () => {
    it("returns 5 for the level_01 rubric (20 quarters max)", () => {
      expect(manager.getMaxStars()).toBe(5);
    });

    it("returns 0 for a level without floors", () => {
      expect(new ScoreManager({ levelId: "office" }).getMaxStars()).toBe(0);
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

    it("max challenge quarters = 6 (3 floors x 2)", () => {
      manager.completeFloor(0);
      manager.completeFloor(1);
      manager.completeFloor(2);
      const payload = manager.getPayload();
      expect(payload.totalQuarters).toBe(6);
      expect(payload.totalStars).toBe(1.5);
    });

    it("scores nothing for a floor without a challenge", () => {
      manager.completeFloor(3);
      expect(manager.getPayload().floors[3].quartersEarned).toBe(0);
    });

    it("ignores a floor outside the rubric", () => {
      manager.recordFloorError(9);
      manager.completeFloor(9);
      manager.completeRepair(9, 0);
      expect(manager.getPayload().totalQuarters).toBe(0);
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
    it.each<[number, number, number]>([
      // Floor 1, worth 2.
      [0, 0, 2],
      [0, 1, 1],
      [0, 5, 1],
      // Floor 2, worth 3.
      [1, 0, 3],
      [1, 1, 2],
      [1, 2, 1],
      [1, 6, 1],
      // Floor 3, worth 5.
      [2, 0, 5],
      [2, 1, 4],
      [2, 2, 3],
      [2, 3, 2],
      [2, 4, 1],
      [2, 9, 1],
      // Floor 4, worth 4.
      [3, 0, 4],
      [3, 1, 3],
      [3, 2, 2],
      [3, 3, 1],
      [3, 7, 1],
    ])("floor index %i with %i wrong validations = %i quarters", (floorIndex, wrong, quarters) => {
      manager.completeRepair(floorIndex, wrong);
      const floor = manager.getPayload().floors[floorIndex];
      expect(floor.repairQuarters).toBe(quarters);
      expect(floor.repairErrors).toBe(wrong);
      expect(floor.repairCompletedAt).not.toBeNull();
    });

    it("does not double-complete a repair", () => {
      manager.completeRepair(1, 0);
      manager.completeRepair(1, 3);
      const floor = manager.getPayload().floors[1];
      expect(floor.repairQuarters).toBe(3);
      expect(floor.repairErrors).toBe(0);
    });

    it("keeps the floor challenge and the repair apart", () => {
      manager.recordFloorError(2);
      manager.completeFloor(2);
      manager.completeRepair(2, 0);
      const payload = manager.getPayload();
      expect(payload.floors[2].quartersEarned).toBe(1);
      expect(payload.floors[2].repairQuarters).toBe(5);
      expect(payload.totalQuarters).toBe(6);
      expect(payload.totalStars).toBe(1.5);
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

    it("gives 5 stars to a level without errors", () => {
      completeWithoutErrors(manager);
      const payload = manager.getPayload();
      expect(payload.totalQuarters).toBe(20);
      expect(payload.totalStars).toBe(5);
      expect(payload.rating).toBe("perfeito");
    });
  });

  describe("getResult", () => {
    it("shows each floor in points out of its rubric weight", () => {
      completeWithoutErrors(manager);
      expect(manager.getResult()).toEqual({
        stars: 5,
        maxStars: 5,
        rubrics: [
          {
            name: "Pedido à IA",
            description: "Pedido",
            points: 20,
            maxPoints: 20,
            errors: 0,
          },
          {
            name: "Uso das fontes",
            description: "Fontes",
            points: 25,
            maxPoints: 25,
            errors: 0,
          },
          {
            name: "Conferência da resposta",
            description: "Conferência",
            points: 35,
            maxPoints: 35,
            errors: 0,
          },
          {
            name: "Decisão final",
            description: "Decisão",
            points: 20,
            maxPoints: 20,
            errors: 0,
          },
        ],
      });
    });

    it("takes 5 points off per quarter lost", () => {
      manager.recordFloorError(0);
      manager.completeFloor(0);
      manager.completeRepair(0, 0);
      manager.completeFloor(1);
      manager.completeRepair(1, 2);
      manager.completeFloor(2);
      manager.completeRepair(2, 1);
      manager.completeRepair(3, 1);

      const result = manager.getResult();
      expect(result.rubrics.map((r) => r.points)).toEqual([15, 15, 30, 15]);
      expect(result.stars).toBe(15 / 4);
    });

    it("counts the errors of the challenge and of the repair together", () => {
      manager.recordFloorError(0);
      manager.recordFloorError(0);
      manager.recordFloorError(0);
      manager.completeFloor(0);
      manager.completeRepair(0, 1);

      const [floor] = manager.getResult().rubrics;
      expect(floor?.errors).toBe(4);
      // The challenge keeps its last quarter: 3 errors cost 5 points, not 15.
      expect(floor?.points).toBe(10);
    });

    it("has no rubrics on a level without floors", () => {
      expect(new ScoreManager({ levelId: "office" }).getResult()).toEqual({
        stars: 0,
        maxStars: 0,
        rubrics: [],
      });
    });
  });

  describe("rating thresholds", () => {
    // A repair worth 5 quarters: each wrong validation takes 20% off.
    function ratingAfter(wrongValidations: number) {
      const single = new ScoreManager({
        levelId: "level_01",
        floors: [
          {
            floorIndex: 0,
            name: "Teste",
            description: "Teste",
            challengeQuarters: 0,
            repairQuarters: 5,
          },
        ],
      });
      single.completeRepair(0, wrongValidations);
      return single.getPayload().rating;
    }

    it.each<[number, string]>([
      [4, "mínimo"],
      [3, "regular"],
      [2, "bom"],
      [1, "ótimo"],
      [0, "perfeito"],
    ])("%i wrong validations of 5 quarters = %s", (wrong, rating) => {
      expect(ratingAfter(wrong)).toBe(rating);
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
