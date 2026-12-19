import type * as Phaser from "phaser";
import {
  LIGHT_DEFAULTS,
  LIGHT_TYPE,
  luma,
  MapLightSet,
  parseMapLights,
  SIREN_DEFAULTS,
  SIREN_TYPE,
} from "./mapLights";

jest.mock("../utils/lightUtils", () => ({
  ...jest.requireActual("../utils/lightUtils"),
  canUseLighting: () => true,
}));

const SCALE = 6;

function tiledObject(
  overrides: Partial<Phaser.Types.Tilemaps.TiledObject>,
): Phaser.Types.Tilemaps.TiledObject {
  return {
    id: 1,
    name: "Lamp",
    type: LIGHT_TYPE,
    x: 160,
    y: 32,
    width: 0,
    height: 0,
    ...overrides,
  };
}

function degrees(value: number) {
  return (value * Math.PI) / 180;
}

function parse(...objects: Phaser.Types.Tilemaps.TiledObject[]) {
  return parseMapLights({ Lights: { objects } }, SCALE);
}

describe("parseMapLights", () => {
  it("places a point light at its point, with the defaults", () => {
    expect(parse(tiledObject({})).lights).toEqual([
      {
        name: "Lamp",
        x: 160 * SCALE,
        y: 32 * SCALE,
        color: LIGHT_DEFAULTS.color,
        radius: LIGHT_DEFAULTS.radius * SCALE,
        intensity: LIGHT_DEFAULTS.intensity,
      },
    ]);
  });

  it("places a rectangle light at its center", () => {
    const [spot] = parse(tiledObject({ width: 16, height: 16 })).lights;
    expect(spot.x).toBe(168 * SCALE);
    expect(spot.y).toBe(40 * SCALE);
  });

  it("places a tile object light at its center, from its bottom corner", () => {
    const [spot] = parse(
      tiledObject({ gid: 329, width: 16, height: 16 }),
    ).lights;
    expect(spot.x).toBe(168 * SCALE);
    expect(spot.y).toBe(24 * SCALE);
  });

  it("reads the optional light properties", () => {
    const [spot] = parse(
      tiledObject({
        properties: [
          { name: "color", type: "color", value: "#ff00ff00" },
          { name: "radius", type: "float", value: 40 },
          { name: "intensity", type: "float", value: 1.5 },
        ],
      }),
    ).lights;
    expect(spot).toMatchObject({
      color: 0x00ff00,
      radius: 40 * SCALE,
      intensity: 1.5,
    });
  });

  it("reads a siren with its own defaults", () => {
    const { lights, sirens } = parse(tiledObject({ type: SIREN_TYPE }));
    expect(lights).toEqual([]);
    expect(sirens).toEqual([
      {
        name: "Lamp",
        x: 160 * SCALE,
        y: 32 * SCALE,
        color: SIREN_DEFAULTS.color,
        radius: SIREN_DEFAULTS.radius * SCALE,
        intensity: SIREN_DEFAULTS.intensity,
        turnsPerSecond: SIREN_DEFAULTS.turnsPerSecond,
        innerAngle: degrees(SIREN_DEFAULTS.beamAngle),
        outerAngle: degrees(SIREN_DEFAULTS.beamAngle + SIREN_DEFAULTS.beamFade),
      },
    ]);
  });

  it("reads the turn speed of a siren", () => {
    const [siren] = parse(
      tiledObject({
        type: SIREN_TYPE,
        properties: [{ name: "turnsPerSecond", type: "float", value: -1 }],
      }),
    ).sirens;
    expect(siren.turnsPerSecond).toBe(-1);
  });

  it("reads how wide the siren beams open", () => {
    const [siren] = parse(
      tiledObject({
        type: SIREN_TYPE,
        properties: [
          { name: "beamAngle", type: "float", value: 40 },
          { name: "beamFade", type: "float", value: 10 },
        ],
      }),
    ).sirens;
    expect(siren.innerAngle).toBeCloseTo(degrees(40));
    expect(siren.outerAngle).toBeCloseTo(degrees(50));
  });

  it("keeps each siren beam within half a turn", () => {
    const [siren] = parse(
      tiledObject({
        type: SIREN_TYPE,
        properties: [
          { name: "beamAngle", type: "float", value: 170 },
          { name: "beamFade", type: "float", value: 30 },
        ],
      }),
    ).sirens;
    expect(siren.innerAngle).toBeCloseTo(degrees(170));
    expect(siren.outerAngle).toBeCloseTo(degrees(180));
  });

  it("reads the floor of a light", () => {
    const [spot] = parse(
      tiledObject({
        properties: [{ name: "floor", type: "int", value: 2 }],
      }),
    ).lights;
    expect(spot.floor).toBe(2);
  });

  it("reads whether a light waits for the blackout", () => {
    const [waits, always] = parse(
      tiledObject({
        properties: [{ name: "blackout", type: "bool", value: true }],
      }),
      tiledObject({}),
    ).lights;
    expect(waits.blackout).toBe(true);
    expect(always.blackout).toBeUndefined();
  });

  it("skips objects of other types", () => {
    expect(parse(tiledObject({ type: "LevelTransition" }))).toEqual({
      lights: [],
      sirens: [],
    });
  });
});

describe("MapLightSet", () => {
  function fakeScene() {
    const lights: { visible: boolean; intensity: number }[] = [];
    const turns: { paused: boolean }[] = [];
    const light = (...args: number[]) => {
      const created = {
        intensity: args[4],
        visible: true,
        setVisible(visible: boolean) {
          created.visible = visible;
        },
      };
      lights.push(created);
      return created;
    };
    const scene = {
      lights: { addLight: light, addConeLight: light },
      tweens: {
        addCounter: () => {
          const turn = {
            paused: false,
            pause: () => {
              turn.paused = true;
            },
            resume: () => {
              turn.paused = false;
            },
          };
          turns.push(turn);
          return turn;
        },
      },
    } as unknown as Phaser.Scene;
    return { scene, lights, turns };
  }

  const onFloor = (floor: number) => [
    { name: "floor", type: "int", value: floor },
  ];

  it("keeps on only the lights of the given floors", () => {
    const { scene, lights, turns } = fakeScene();
    const set = new MapLightSet(
      scene,
      parse(
        tiledObject({ properties: onFloor(1) }),
        tiledObject({ properties: onFloor(2) }),
        tiledObject({ type: SIREN_TYPE, properties: onFloor(2) }),
        tiledObject({}),
      ),
    );
    // Two lights with a floor, one without, then the two siren beams.
    const [first, second, always, ...beams] = lights;

    set.showFloors([1]);
    expect(first.visible).toBe(true);
    expect(second.visible).toBe(false);
    expect(always.visible).toBe(true);
    expect(beams.map((beam) => beam.visible)).toEqual([false, false]);
    expect(turns[0].paused).toBe(true);

    set.showFloors([1, 2]);
    expect(second.visible).toBe(true);
    expect(beams.map((beam) => beam.visible)).toEqual([true, true]);
    expect(turns[0].paused).toBe(false);
  });

  it("keeps a blackout light off until the scene's light goes out", () => {
    const { scene, lights } = fakeScene();
    const set = new MapLightSet(
      scene,
      parse(
        tiledObject({
          properties: [
            { name: "blackout", type: "bool", value: true },
            { name: "intensity", type: "float", value: 2 },
          ],
        }),
        tiledObject({}),
      ),
    );
    const [computer, lamp] = lights;
    expect(computer.intensity).toBe(0);
    expect(lamp.intensity).toBe(LIGHT_DEFAULTS.intensity);

    set.setBlackout(0.5);
    expect(computer.intensity).toBe(1);
    set.setBlackout(2);
    expect(computer.intensity).toBe(2);
    expect(lamp.intensity).toBe(LIGHT_DEFAULTS.intensity);
  });
});

describe("luma", () => {
  it("weighs green most, then red, then blue", () => {
    expect(luma(0x000000)).toBe(0);
    expect(luma(0xffffff)).toBeCloseTo(255);
    expect(luma(0x00ff00)).toBeGreaterThan(luma(0xff0000));
    expect(luma(0xff0000)).toBeGreaterThan(luma(0x0000ff));
  });

  it("finds the office blackout darker than its default light", () => {
    expect(luma(0x56607a)).toBeLessThan(luma(0xd9d9d9));
  });
});
