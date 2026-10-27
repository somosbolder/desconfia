import {
  findTarget,
  nearPortal,
  STAND_LIFT,
  STAND_OFFSET_X,
  standPoint,
  targetFromTiled,
  testApiEnabled,
} from "./testApi";

describe("testApiEnabled", () => {
  it("is off in production only", () => {
    expect(testApiEnabled("production")).toBe(false);
    expect(testApiEnabled("development")).toBe(true);
    expect(testApiEnabled("staging")).toBe(true);
  });
});

describe("targetFromTiled", () => {
  it("stands a point where it is", () => {
    expect(targetFromTiled({ name: "SW_1", x: 318, y: 896 }, 6)).toEqual({
      name: "SW_1",
      x: 1908,
      y: 5376,
    });
  });

  it("stands a rectangle on the middle of its bottom edge", () => {
    expect(
      targetFromTiled(
        { name: "Computer", x: 131, y: 44, width: 20, height: 36 },
        6,
      ),
    ).toEqual({ name: "Computer", x: 846, y: 480 });
  });

  it("keeps a tile object's y, which is already its bottom", () => {
    expect(
      targetFromTiled(
        { name: "Desk", x: 10, y: 50, width: 20, height: 30, gid: 7 },
        2,
      ),
    ).toEqual({ name: "Desk", x: 40, y: 100 });
  });

  it("skips an object without a name or position", () => {
    expect(targetFromTiled({ x: 1, y: 2 }, 6)).toBeNull();
    expect(targetFromTiled({ name: "PH_1" }, 6)).toBeNull();
  });
});

describe("findTarget", () => {
  const targets = [
    { name: "PH_1", x: 3018, y: 5346 },
    { name: "SW_2", x: 2190, y: 5376 },
  ];

  it("finds a target by Tiled name", () => {
    expect(findTarget("SW_2", targets)).toBe(targets[1]);
  });

  it("names the known targets when the name is unknown", () => {
    expect(() => findTarget("SW_9", targets)).toThrow(
      'No Tiled object "SW_9". Known: PH_1, SW_2',
    );
  });
});

describe("standPoint", () => {
  it("lands Marli left of the target and above its base", () => {
    expect(standPoint({ name: "PH_1", x: 3018, y: 5346 })).toEqual({
      x: 3018 - STAND_OFFSET_X,
      y: 5346 - STAND_LIFT,
    });
  });
});

describe("nearPortal", () => {
  const target = { name: "X", x: 0, y: 5376 };

  it("is true within a portal's reach on the same floor", () => {
    expect(nearPortal(3300, target, [{ x: 3330, y: 5330 }])).toBe(true);
  });

  it("is false away from portals or on another floor", () => {
    expect(nearPortal(2978, target, [{ x: 3330, y: 5330 }])).toBe(false);
    expect(nearPortal(3300, target, [{ x: 3330, y: 3900 }])).toBe(false);
  });
});
