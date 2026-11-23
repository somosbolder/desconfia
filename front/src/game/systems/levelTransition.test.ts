import type * as Phaser from "phaser";
import {
  findNearbyLevelTransition,
  LEVEL_TRANSITION_TYPE,
  type LevelTransitionSpot,
  parseLevelTransitions,
  RETURN_OFFSET_X,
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
