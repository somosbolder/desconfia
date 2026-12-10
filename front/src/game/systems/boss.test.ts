import { BOSS } from "../objects/BossConfig";
import {
  aimDirection,
  attackDelay,
  BossFight,
  BossRoute,
  bossBox,
  bossSwitchNames,
  bounceOnTiles,
  drillRotation,
  namedObject,
  readBossPatterns,
  type SparkTerrain,
  shuffledOrder,
  staggerSway,
  volleyShots,
} from "./boss";

/** A random source that returns `values` in turn, then 0. */
function sequence(...values: number[]) {
  return () => values.shift() ?? 0;
}

const square = {
  name: "BossPathPattern1",
  points: [
    { x: 0, y: 0 },
    { x: 100, y: 0 },
    { x: 100, y: 100 },
    { x: 0, y: 100 },
    { x: 0, y: 0 },
  ],
};

const line = {
  name: "BossPathPattern2",
  points: [
    { x: 0, y: 0 },
    { x: 0, y: 50 },
  ],
};

describe("readBossPatterns", () => {
  beforeEach(() => jest.spyOn(console, "warn").mockImplementation(() => {}));
  afterEach(() => jest.restoreAllMocks());

  it("scales a polygon to world px from its object's position and closes it", () => {
    const [pattern] = readBossPatterns(
      [
        {
          name: "BossPathPattern1",
          objects: [
            {
              x: 10,
              y: 20,
              polygon: [
                { x: 0, y: 0 },
                { x: 5, y: 0 },
                { x: 5, y: 5 },
              ],
            },
          ],
        },
      ],
      6,
    );
    expect(pattern.points).toEqual([
      { x: 60, y: 120 },
      { x: 90, y: 120 },
      { x: 90, y: 150 },
      { x: 60, y: 120 },
    ]);
  });

  it("leaves a polyline open", () => {
    const [pattern] = readBossPatterns(
      [
        {
          name: "BossPathPattern1",
          objects: [
            {
              x: 0,
              y: 0,
              polyline: [
                { x: 0, y: 0 },
                { x: 4, y: 0 },
              ],
            },
          ],
        },
      ],
      1,
    );
    expect(pattern.points).toEqual([
      { x: 0, y: 0 },
      { x: 4, y: 0 },
    ]);
  });

  it("orders the layers by their number, not by the map's order", () => {
    const layer = (name: string) => ({
      name,
      objects: [
        {
          polyline: [
            { x: 0, y: 0 },
            { x: 1, y: 0 },
          ],
        },
      ],
    });
    const patterns = readBossPatterns(
      [
        layer("BossPathPattern10"),
        layer("Lasers"),
        layer("BossPathPattern2"),
        layer("BossPathPattern1"),
        layer("BossPathPatternX"),
      ],
      1,
    );
    expect(patterns.map((pattern) => pattern.name)).toEqual([
      "BossPathPattern1",
      "BossPathPattern2",
      "BossPathPattern10",
    ]);
  });

  it("skips with a warning a layer without a path to follow", () => {
    const patterns = readBossPatterns(
      [
        { name: "BossPathPattern1", objects: [{ x: 1, y: 1 }] },
        {
          name: "BossPathPattern2",
          objects: [{ polygon: [{ x: 3, y: 3 }] }],
        },
      ],
      1,
    );
    expect(patterns).toEqual([]);
    expect(console.warn).toHaveBeenCalledTimes(2);
  });
});

describe("shuffledOrder", () => {
  it("returns every index once", () => {
    for (let run = 0; run < 20; run++) {
      expect(shuffledOrder(3).sort()).toEqual([0, 1, 2]);
    }
  });

  it("follows the random source", () => {
    // Swaps 2 with 0, then 1 with 1.
    expect(shuffledOrder(3, sequence(0, 0.99))).toEqual([2, 1, 0]);
  });
});

describe("BossRoute", () => {
  it("starts on the first point of the first pattern of the turn", () => {
    const route = new BossRoute([square, line], sequence(0));
    // [0, 1] swapped: the line runs first.
    expect(route.pattern.name).toBe("BossPathPattern2");
    expect(route.position()).toEqual({ x: 0, y: 0 });
  });

  it("moves the same distance along the path, around its corners", () => {
    const route = new BossRoute([square], sequence());
    expect(route.advance(40)).toEqual({ x: 40, y: 0 });
    expect(route.advance(80)).toEqual({ x: 100, y: 20 });
  });

  it("runs each pattern once per turn, in a new order each turn", () => {
    const at = (name: string, x: number) => ({
      name,
      points: [
        { x, y: 0 },
        { x: x + 10, y: 0 },
      ],
    });
    // Turn 1 keeps [A, B, C]. Turn 2 swaps to [C, B, A], then to [B, C, A].
    const route = new BossRoute(
      [at("A", 0), at("B", 100), at("C", 200)],
      sequence(0.99, 0.99, 0, 0),
    );
    const seen = [route.pattern.name];
    // Both turns take 650 px, travel between the patterns included.
    for (let step = 0; step < 645; step++) {
      route.advance(1);
      if (route.pattern.name !== seen[seen.length - 1]) {
        seen.push(route.pattern.name);
      }
    }
    expect(seen).toEqual(["A", "B", "C", "B", "C", "A"]);
  });

  it("goes straight to a pattern that starts elsewhere", () => {
    const away = {
      name: "BossPathPattern2",
      points: [
        { x: 300, y: 0 },
        { x: 300, y: 100 },
      ],
    };
    const route = new BossRoute([line, away], sequence(0.99));
    // Down the line, then 50 of the 300 px to the next start.
    route.advance(100);
    expect(route.pattern.name).toBe("BossPathPattern2");
    const at = route.position();
    expect(at.x).toBeCloseTo(300 * (50 / Math.hypot(300, 50)));
  });

  it("goes past a point repeated in a row", () => {
    const repeated = {
      name: "BossPathPattern1",
      points: [
        { x: 0, y: 0 },
        { x: 0, y: 0 },
        { x: 10, y: 0 },
      ],
    };
    const route = new BossRoute([repeated], sequence());
    expect(route.advance(5)).toEqual({ x: 5, y: 0 });
  });

  it("needs a pattern", () => {
    expect(() => new BossRoute([])).toThrow();
  });
});

describe("BossFight", () => {
  it("answers no switch before it begins", () => {
    const fight = new BossFight(2, 3);
    expect(fight.unlocked).toBeNull();
    expect(fight.fire(0)).toBe(false);
  });

  it("lets only the unlocked switch fire, and the next one after the shot", () => {
    const fight = new BossFight(2, 3);
    fight.begin();
    expect(fight.unlocked).toBe(0);
    expect(fight.fire(1)).toBe(false);
    expect(fight.fire(0)).toBe(true);
    expect(fight.unlocked).toBeNull();
    expect(fight.fire(0)).toBe(false);
    expect(fight.endShot()).toBe(1);
    expect(fight.fire(1)).toBe(true);
    expect(fight.endShot()).toBe(0);
  });

  it("counts one hit per shot", () => {
    const fight = new BossFight(2, 3);
    fight.begin();
    expect(fight.hit()).toBe(false);
    fight.fire(0);
    expect(fight.hit()).toBe(true);
    expect(fight.hit()).toBe(false);
    expect(fight.health).toBe(2);
  });

  it("is beaten by the last hit, which locks every switch", () => {
    const fight = new BossFight(2, 2);
    fight.begin();
    fight.fire(0);
    fight.hit();
    fight.endShot();
    fight.fire(1);
    fight.hit();
    expect(fight.beaten).toBe(true);
    expect(fight.state).toBe("over");
    expect(fight.endShot()).toBeNull();
    expect(fight.unlocked).toBeNull();
  });

  it("ends without being beaten when the floor ends it", () => {
    const fight = new BossFight(2, 3);
    fight.begin();
    fight.finish();
    expect(fight.beaten).toBe(false);
    expect(fight.fire(0)).toBe(false);
  });
});

describe("bossBox", () => {
  it("is the art centered on the boss, less the inset on each side", () => {
    expect(bossBox(100, 50, 40, 20)).toEqual({
      left: 80,
      right: 120,
      top: 40,
      bottom: 60,
    });
    expect(bossBox(100, 50, 40, 20, 0.25)).toEqual({
      left: 90,
      right: 110,
      top: 45,
      bottom: 55,
    });
  });
});

describe("volleyShots", () => {
  const box = { left: 0, right: 100, top: 0, bottom: 60 };

  it("throws eight drills, the straight ones from the middle of a side and the slanted ones from a corner", () => {
    const starts = volleyShots(box).map(({ x, y }) => ({ x, y }));
    expect(starts).toEqual([
      { x: 50, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 30 },
      { x: 100, y: 60 },
      { x: 50, y: 60 },
      { x: 0, y: 60 },
      { x: 0, y: 30 },
      { x: 0, y: 0 },
    ]);
  });

  it("sends each drill away from the box, one unit a step", () => {
    for (const { x, y, direction } of volleyShots(box)) {
      expect(Math.hypot(direction.x, direction.y)).toBeCloseTo(1);
      const after = { x: x + direction.x, y: y + direction.y };
      const inside =
        after.x > box.left &&
        after.x < box.right &&
        after.y > box.top &&
        after.y < box.bottom;
      expect(inside).toBe(false);
    }
  });

  it("turns each drill a further eighth of a turn, clockwise from up", () => {
    volleyShots(box).forEach(({ rotation }, index) => {
      expectSameAngle(rotation, (index * Math.PI) / 4);
    });
  });
});

/** Both angles point the same way on screen: they differ by whole turns. */
function expectSameAngle(actual: number, expected: number) {
  expect(Math.cos(actual)).toBeCloseTo(Math.cos(expected));
  expect(Math.sin(actual)).toBeCloseTo(Math.sin(expected));
}

describe("drillRotation", () => {
  it("turns the art, whose tip points up, toward the way it flies", () => {
    expectSameAngle(drillRotation({ x: 0, y: -1 }), 0);
    expectSameAngle(drillRotation({ x: 1, y: 0 }), Math.PI / 2);
    expectSameAngle(drillRotation({ x: 0, y: 1 }), Math.PI);
    expectSameAngle(
      drillRotation({ x: -Math.SQRT1_2, y: -Math.SQRT1_2 }),
      -Math.PI / 4,
    );
  });
});

describe("attackDelay", () => {
  it("spans the configured delays", () => {
    const { MIN_DELAY_MS, MAX_DELAY_MS } = BOSS.MULTI_ATTACK;
    expect(attackDelay(() => 0)).toBe(MIN_DELAY_MS);
    expect(attackDelay(() => 0.5)).toBe((MIN_DELAY_MS + MAX_DELAY_MS) / 2);
    expect(attackDelay(() => 0.999)).toBeLessThan(MAX_DELAY_MS);
  });
});

describe("staggerSway", () => {
  it("starts and ends where the boss stopped", () => {
    expect(staggerSway(0, 800, 12, 200)).toBe(0);
    expect(staggerSway(800, 800, 12, 200)).toBe(0);
    expect(staggerSway(900, 800, 12, 200)).toBe(0);
  });

  it("sways to both sides within its amplitude", () => {
    const sways = Array.from({ length: 79 }, (_, i) =>
      staggerSway((i + 1) * 10, 800, 12, 200),
    );
    expect(Math.max(...sways)).toBeGreaterThan(6);
    expect(Math.min(...sways)).toBeLessThan(-6);
    for (const sway of sways) expect(Math.abs(sway)).toBeLessThanOrEqual(12);
  });

  it("dies out toward the end", () => {
    // A quarter sway in, then the same point of a later sway.
    const early = staggerSway(50, 800, 12, 200);
    const late = staggerSway(650, 800, 12, 200);
    expect(late).toBeGreaterThan(0);
    expect(late).toBeLessThan(early / 2);
  });
});

describe("aimDirection", () => {
  it("points from one point to the other, one unit long", () => {
    const way = aimDirection({ x: 10, y: 20 }, { x: 40, y: 60 });
    expect(way.x).toBeCloseTo(0.6);
    expect(way.y).toBeCloseTo(0.8);
    expect(Math.hypot(way.x, way.y)).toBeCloseTo(1);
  });

  it("points straight down when both points are the same", () => {
    expect(aimDirection({ x: 5, y: 5 }, { x: 5, y: 5 })).toEqual({
      x: 0,
      y: 1,
    });
  });
});

describe("bounceOnTiles", () => {
  const BOUNCE = 0.5;
  const FRICTION = 0.8;
  /** Steps of 0.1 s, so each move is a tenth of the speed. */
  const STEP = 0.1;
  /** Tiles where the predicates say, none by default. */
  function terrain({
    solid = (_x: number, _y: number) => false,
    platform = (_x: number, _y: number) => false,
  } = {}): SparkTerrain {
    return { isSolid: solid, isPlatform: platform };
  }
  /** A spark that just moved `STEP` s at its speed, to `x`, `y`. */
  function spark(x: number, y: number, velocityX: number, velocityY: number) {
    return { x, y, velocityX, velocityY };
  }
  const floorBelow100 = terrain({ solid: (_x, y) => y >= 100 });

  it("leaves a spark in open air as it is", () => {
    const moved = spark(50, 50, 30, 40);
    bounceOnTiles(moved, STEP, terrain(), BOUNCE, FRICTION);
    expect(moved).toEqual(spark(50, 50, 30, 40));
  });

  it("puts a spark that fell into the ground back, bouncing up and slowing its slide", () => {
    // From y 95 to y 105, into the ground.
    const moved = spark(50, 105, 20, 100);
    bounceOnTiles(moved, STEP, floorBelow100, BOUNCE, FRICTION);
    expect(moved.x).toBe(50);
    expect(moved.y).toBeCloseTo(95);
    expect(moved.velocityY).toBeCloseTo(-50);
    expect(moved.velocityX).toBeCloseTo(16);
  });

  it("bounces a spark down off a ceiling, keeping its slide", () => {
    const ceiling = terrain({ solid: (_x, y) => y < 0 });
    // From y 5 to y -5, into the ceiling.
    const moved = spark(50, -5, 20, -100);
    bounceOnTiles(moved, STEP, ceiling, BOUNCE, FRICTION);
    expect(moved.y).toBeCloseTo(5);
    expect(moved.velocityY).toBeCloseTo(50);
    expect(moved.velocityX).toBe(20);
  });

  it("bounces a spark back off a wall at its side", () => {
    const wall = terrain({ solid: (x) => x >= 100 });
    // From x 95 to x 105, into the wall, while falling.
    const moved = spark(105, 50, 100, 10);
    bounceOnTiles(moved, STEP, wall, BOUNCE, FRICTION);
    expect(moved.x).toBeCloseTo(95);
    expect(moved.velocityX).toBeCloseTo(-50);
    expect(moved.y).toBe(50);
    expect(moved.velocityY).toBe(10);
  });

  /** A one-way platform tile from y 100 to y 200. */
  const platform = terrain({ platform: (_x, y) => y >= 100 && y < 200 });

  it("lands a spark that falls onto a one-way platform from above", () => {
    const moved = spark(50, 105, 0, 100);
    bounceOnTiles(moved, STEP, platform, BOUNCE, FRICTION);
    expect(moved.y).toBeCloseTo(95);
    expect(moved.velocityY).toBeCloseTo(-50);
  });

  it("lets a spark rise through a one-way platform", () => {
    // From y 205 to y 195, up into the platform from below.
    const moved = spark(50, 195, 0, -100);
    bounceOnTiles(moved, STEP, platform, BOUNCE, FRICTION);
    expect(moved).toEqual(spark(50, 195, 0, -100));
  });

  it("lets a spark fall on through a one-way platform it entered from the side", () => {
    // Already within the platform's row, and still falling.
    const moved = spark(50, 160, 30, 100);
    bounceOnTiles(moved, STEP, platform, BOUNCE, FRICTION);
    expect(moved).toEqual(spark(50, 160, 30, 100));
  });
});

describe("bossSwitchNames", () => {
  it("collects the switches of every floor with a boss", () => {
    const names = bossSwitchNames([
      {},
      {
        boss: {
          switches: [
            { switch: "SW_5", laser: "LZ_8" },
            { switch: "SW_4", laser: "LZ_9" },
          ],
          respawnPoint: "RP_4",
        },
      },
    ]);
    expect([...names]).toEqual(["SW_5", "SW_4"]);
  });
});

describe("namedObject", () => {
  it("finds an object by name and class in any layer", () => {
    const point = { name: "RP_4", type: "RespawnPoint" };
    const layers = [
      { objects: [{ name: "RP_4", type: "Laser" }] },
      { objects: [point] },
    ];
    expect(namedObject(layers, "RP_4", "RespawnPoint")).toBe(point);
    expect(namedObject(layers, "RP_5", "RespawnPoint")).toBeUndefined();
  });
});
