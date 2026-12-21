import type * as Phaser from "phaser";
import {
  BADGE_BOARD_RANGE,
  BADGE_BOARD_TYPE,
  type BadgeBoardSpot,
  boardReachX,
  findNearbyBadgeBoard,
  parseBadgeBoards,
} from "./badgeBoard";

const SCALE = 6;

function tiledObject(
  overrides: Partial<Phaser.Types.Tilemaps.TiledObject>,
): Phaser.Types.Tilemaps.TiledObject {
  return {
    id: 1,
    name: "BadgeBoard",
    x: 356,
    y: 114,
    width: 63,
    height: 62,
    type: BADGE_BOARD_TYPE,
    ...overrides,
  };
}

const SPOT: BadgeBoardSpot = {
  name: "BadgeBoard",
  left: 1000,
  right: 1400,
  x: 1200,
  top: 600,
  bottom: 1000,
};

describe("parseBadgeBoards", () => {
  it("scales a BadgeBoard rectangle to world px", () => {
    const spots = parseBadgeBoards(
      { Interactables: { objects: [tiledObject({})] } },
      SCALE,
    );
    expect(spots).toEqual([
      {
        name: "BadgeBoard",
        left: 356 * SCALE,
        right: 419 * SCALE,
        x: 387.5 * SCALE,
        top: 114 * SCALE,
        bottom: 176 * SCALE,
      },
    ]);
  });

  it("skips objects of other classes", () => {
    const spots = parseBadgeBoards(
      {
        Interactables: { objects: [tiledObject({ type: "LevelTransition" })] },
      },
      SCALE,
    );
    expect(spots).toEqual([]);
  });
});

describe("boardReachX", () => {
  it("is the player's x along the board, and the nearest edge past it", () => {
    expect(boardReachX(SPOT, 1100)).toBe(1100);
    expect(boardReachX(SPOT, 900)).toBe(1000);
    expect(boardReachX(SPOT, 1500)).toBe(1400);
  });
});

describe("findNearbyBadgeBoard", () => {
  it("finds the board from anywhere along its base", () => {
    expect(findNearbyBadgeBoard([SPOT], 1010, 1000)).toBe(SPOT);
    expect(findNearbyBadgeBoard([SPOT], 1390, 1000)).toBe(SPOT);
  });

  it("reaches past an edge up to the range", () => {
    expect(
      findNearbyBadgeBoard([SPOT], 1000 - BADGE_BOARD_RANGE + 1, 1000),
    ).toBe(SPOT);
    expect(findNearbyBadgeBoard([SPOT], 1000 - BADGE_BOARD_RANGE, 1000)).toBe(
      null,
    );
  });

  it("ignores a player on another floor", () => {
    expect(findNearbyBadgeBoard([SPOT], 1200, 1000 + BADGE_BOARD_RANGE)).toBe(
      null,
    );
  });
});
