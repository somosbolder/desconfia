import {
  coinHitbox,
  floorLines,
  floorOf,
  gateLabelText,
  parseTokenSpots,
  type TokenSpot,
  tokenShortfall,
  tokensAsked,
  tokensUpTo,
  touches,
} from "./aiTokens";

const SCALE = 6;

/** The archive's floor lines, in map px. */
const ARCHIVE_LINES = [
  { floor: 1, floorY: 896 },
  { floor: 2, floorY: 672 },
  { floor: 3, floorY: 448 },
  { floor: 4, floorY: 224 },
];

function spot(x: number, y: number): TokenSpot {
  return { id: 1, name: "T_1", x, y };
}

describe("parseTokenSpots", () => {
  it("keeps only the objects of class Token, scaled to the world", () => {
    const spots = parseTokenSpots(
      [
        {
          objects: [
            { id: 117, name: "T_1", type: "Token", x: 520, y: 892 },
            { id: 81, name: "1", type: "Portal", x: 555, y: 661 },
          ],
        },
        { objects: [{ id: 122, name: "T_6", type: "Token", x: 730, y: 444 }] },
      ],
      SCALE,
    );
    expect(spots).toEqual([
      { id: 117, name: "T_1", x: 3120, y: 5352 },
      { id: 122, name: "T_6", x: 4380, y: 2664 },
    ]);
  });

  it("names an unnamed token by its id", () => {
    const [token] = parseTokenSpots(
      [{ objects: [{ id: 9, name: "", type: "Token", x: 1, y: 2 }] }],
      1,
    );
    expect(token?.name).toBe("9");
  });

  it("stands a rectangle on the middle of its bottom edge", () => {
    const [token] = parseTokenSpots(
      [
        {
          objects: [
            { id: 3, type: "Token", x: 10, y: 20, width: 8, height: 4 },
          ],
        },
      ],
      2,
    );
    expect(token).toMatchObject({ x: 28, y: 48 });
  });

  it("skips an object without a position", () => {
    expect(
      parseTokenSpots([{ objects: [{ id: 4, type: "Token" }] }], SCALE),
    ).toEqual([]);
  });
});

describe("coinHitbox and touches", () => {
  const coin = coinHitbox(spot(600, 1000), SCALE, 3);

  it("insets the coin's art on each side", () => {
    // 20x21 texels, less 3 on each side, at scale 6.
    expect(coin).toEqual({ left: 558, right: 642, top: 892, bottom: 982 });
  });

  it("counts Marli's body over the coin as a touch", () => {
    const body = { left: 600, right: 666, top: 800, bottom: 1000 };
    expect(touches(body, coin)).toBe(true);
  });

  it("does not count a body that only reaches the coin's edge", () => {
    const body = { left: 642, right: 700, top: 800, bottom: 1000 };
    expect(touches(body, coin)).toBe(false);
  });

  it("does not count a body above the coin", () => {
    const body = { left: 600, right: 666, top: 600, bottom: 892 };
    expect(touches(body, coin)).toBe(false);
  });
});

describe("floorLines and floorOf", () => {
  it("keeps the first elevator line of each floor", () => {
    expect(
      floorLines([
        { floor: 2, floorY: 672 },
        { floor: 1, floorY: 896 },
        { floor: 2, floorY: 999 },
        { floorY: 10 },
      ]),
    ).toEqual([
      { floor: 2, floorY: 672 },
      { floor: 1, floorY: 896 },
    ]);
  });

  it("puts a point on the first floor line at or below it", () => {
    expect(floorOf(892, ARCHIVE_LINES)).toBe(1);
    expect(floorOf(896, ARCHIVE_LINES)).toBe(1);
    expect(floorOf(668, ARCHIVE_LINES)).toBe(2);
    expect(floorOf(444, ARCHIVE_LINES)).toBe(3);
    expect(floorOf(200, ARCHIVE_LINES)).toBe(4);
  });

  it("finds no floor below the lowest line", () => {
    expect(floorOf(900, ARCHIVE_LINES)).toBeUndefined();
  });
});

describe("tokensUpTo", () => {
  it("counts the tokens on a floor and below it", () => {
    const spots = [spot(0, 892), spot(0, 668), spot(0, 444), spot(0, 200)];
    expect(tokensUpTo(spots, ARCHIVE_LINES, 3)).toBe(3);
    expect(tokensUpTo(spots, ARCHIVE_LINES, 1)).toBe(1);
  });
});

describe("tokensAsked", () => {
  it("asks the cost of the floor an elevator goes up into", () => {
    expect(tokensAsked(3, 4, 3)).toBe(3);
  });

  it("asks nothing going down, or into a floor without a cost", () => {
    expect(tokensAsked(4, 3, 3)).toBe(0);
    expect(tokensAsked(2, 3, undefined)).toBe(0);
  });

  it("asks nothing from an elevator without floors", () => {
    expect(tokensAsked(undefined, 4, 3)).toBe(0);
    expect(tokensAsked(3, undefined, 3)).toBe(0);
  });
});

describe("gateLabelText", () => {
  it("counts the collected tokens up to the cost", () => {
    expect(gateLabelText(0, 3)).toBe("x 0/3");
    expect(gateLabelText(2, 3)).toBe("x 2/3");
    expect(gateLabelText(5, 3)).toBe("x 3/3");
  });
});

describe("tokenShortfall", () => {
  const gates = [{ fromFloor: 3, toFloor: 4, required: 3 }];

  it("counts what the elevator up from Marli's floor still asks", () => {
    expect(tokenShortfall(gates, 3, 0)).toEqual({ missing: 3, toFloor: 4 });
    expect(tokenShortfall(gates, 3, 2)).toEqual({ missing: 1, toFloor: 4 });
  });

  it("is null once Marli collected enough", () => {
    expect(tokenShortfall(gates, 3, 3)).toBeNull();
    expect(tokenShortfall(gates, 3, 5)).toBeNull();
  });

  it("is null on a floor whose elevator up asks nothing", () => {
    expect(tokenShortfall(gates, 2, 0)).toBeNull();
    expect(tokenShortfall(gates, 4, 0)).toBeNull();
  });

  it("is null off the floors, or for an elevator without a target", () => {
    expect(tokenShortfall(gates, null, 0)).toBeNull();
    expect(tokenShortfall([{ fromFloor: 3, required: 3 }], 3, 0)).toBeNull();
  });
});
