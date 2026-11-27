import type * as Phaser from "phaser";
import {
  findNearbyLevelTransition,
  LEVEL_TRANSITION_TYPE,
  type LevelTransitionSpot,
  leadsTo,
  levelChain,
  parseLevelTransitions,
  previousLevelOf,
  RETURN_OFFSET_X,
  resolveLevelTarget,
} from "./levelTransition";

const SCALE = 6;

function tiledObject(
  overrides: Partial<Phaser.Types.Tilemaps.TiledObject>,
): Phaser.Types.Tilemaps.TiledObject {
  return {
    id: 1,
    name: "Computer",
    x: 99,
    y: 44,
    width: 20,
    height: 36,
    ...overrides,
  };
}

describe("parseLevelTransitions", () => {
  it("scales a LevelTransition rectangle to world px", () => {
    const spots = parseLevelTransitions(
      {
        Interactables: {
          objects: [
            tiledObject({
              type: LEVEL_TRANSITION_TYPE,
              properties: [
                { name: "targetLevelId", type: "string", value: "level_01" },
              ],
            }),
          ],
        },
      },
      SCALE,
    );

    expect(spots).toEqual([
      {
        name: "Computer",
        targetLevelId: "level_01",
        x: 109 * SCALE,
        top: 44 * SCALE,
        bottom: 80 * SCALE,
      },
    ]);
  });

  it("ignores other object types", () => {
    const spots = parseLevelTransitions(
      { PlayerSpawn: { objects: [tiledObject({ name: "SpawnPoint" })] } },
      SCALE,
    );

    expect(spots).toEqual([]);
  });

  it("skips a LevelTransition without targetLevelId", () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});

    const spots = parseLevelTransitions(
      {
        Interactables: {
          objects: [tiledObject({ type: LEVEL_TRANSITION_TYPE })],
        },
      },
      SCALE,
    );

    expect(spots).toEqual([]);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});

describe("findNearbyLevelTransition", () => {
  const near: LevelTransitionSpot = {
    name: "near",
    targetLevelId: "a",
    x: 600,
    top: 300,
    bottom: 480,
  };
  const far: LevelTransitionSpot = { ...near, name: "far", x: 1000 };

  it("returns the closest spot in range of the player's feet", () => {
    expect(findNearbyLevelTransition([far, near], 620, 480)).toBe(near);
  });

  it("returns null when every spot is out of range", () => {
    expect(findNearbyLevelTransition([near, far], 200, 480)).toBeNull();
  });

  it("reaches a spot from where the player comes back from its level", () => {
    const x = near.x - RETURN_OFFSET_X;
    expect(findNearbyLevelTransition([near], x, near.bottom)).toBe(near);
  });
});

describe("the level a spot leads to", () => {
  const NEXT: Record<string, string> = {
    level_01: "level_02",
    level_02: "level_03",
  };
  const nextOf = (levelId: string) => NEXT[levelId];
  const done =
    (...levels: string[]) =>
    (levelId: string) =>
      levels.includes(levelId);
  const computer: LevelTransitionSpot = {
    name: "Computer",
    targetLevelId: "level_01",
    x: 0,
    top: 0,
    bottom: 0,
  };

  it("follows the next levels in order", () => {
    expect(levelChain("level_01", nextOf)).toEqual([
      "level_01",
      "level_02",
      "level_03",
    ]);
  });

  it("stops at a loop in the chain", () => {
    expect(levelChain("a", (id) => (id === "a" ? "b" : "a"))).toEqual([
      "a",
      "b",
    ]);
  });

  it("opens the first level that is not completed", () => {
    expect(resolveLevelTarget("level_01", nextOf, done())).toBe("level_01");
    expect(resolveLevelTarget("level_01", nextOf, done("level_01"))).toBe(
      "level_02",
    );
    expect(
      resolveLevelTarget("level_01", nextOf, done("level_01", "level_02")),
    ).toBe("level_03");
  });

  it("stays on the last level once all are completed", () => {
    expect(
      resolveLevelTarget(
        "level_01",
        nextOf,
        done("level_01", "level_02", "level_03"),
      ),
    ).toBe("level_03");
  });

  it("brings Marli back to the spot of every level in its chain", () => {
    expect(leadsTo(computer, "level_01", nextOf)).toBe(true);
    expect(leadsTo(computer, "level_02", nextOf)).toBe(true);
    expect(leadsTo(computer, "office", nextOf)).toBe(false);
  });
});

describe("previousLevelOf", () => {
  const next: Record<string, string> = { level_01: "level_02" };
  const nextOf = (id: string) => next[id];
  const ids = ["office", "level_01", "level_02"];

  it("finds the level whose next level is the given one", () => {
    expect(previousLevelOf("level_02", ids, nextOf)).toBe("level_01");
  });

  it("gives undefined for the first level", () => {
    expect(previousLevelOf("level_01", ids, nextOf)).toBeUndefined();
  });
});
