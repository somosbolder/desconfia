import type * as Phaser from "phaser";
import { MOVING_PLATFORM } from "../objects/MovingPlatformConfig";
import {
  type Box,
  initialPlatformState,
  type PlatformPath,
  parsePlatformImages,
  platformTrack,
  type RiddenPlatform,
  type Rider,
  type RideState,
  readPlatformImage,
  readPlatformOneWay,
  readPlatformPath,
  standsOn,
  stepPlatform,
  stepRide,
  touchesLeadingFace,
  travelledAlong,
} from "./movingPlatform";

const SCALE = 3;

function tiledPlatform(
  properties: Record<string, unknown>,
): Phaser.Types.Tilemaps.TiledObject {
  return {
    id: 1,
    name: "MP_1",
    type: "MovingPlatform",
    x: 0,
    y: 0,
    width: 32,
    height: 8,
    properties: Object.entries(properties).map(([name, value]) => ({
      name,
      type:
        typeof value === "number"
          ? "float"
          : typeof value === "boolean"
            ? "bool"
            : "string",
      value,
    })),
  } as Phaser.Types.Tilemaps.TiledObject;
}

function path(overrides: Partial<PlatformPath> = {}): PlatformPath {
  return {
    distanceX: 100,
    distanceY: 0,
    speed: 50,
    pauseMs: 500,
    startDelayMs: 0,
    mode: "pingpong",
    ...overrides,
  };
}

/**
 * Runs a platform for `seconds` with physics steps of `dt`, as Arcade moves
 * a body by its velocity, and samples where it stands every 0.1 s.
 */
function simulate(platformPath: PlatformPath, dt: number, seconds: number) {
  const track = platformTrack(platformPath, SCALE);
  let state = initialPlatformState(platformPath);
  let x = 0;
  let y = 0;
  const samples: { t: number; x: number; y: number }[] = [];
  const speeds: number[] = [];
  const steps = Math.round(seconds / dt);
  const stepsPerSample = Math.round(0.1 / dt);
  for (let i = 1; i <= steps; i++) {
    const next = stepPlatform(
      state,
      track,
      travelledAlong(track, x, y),
      dt,
      false,
    );
    state = next.state;
    x += next.vx * dt;
    y += next.vy * dt;
    speeds.push(Math.hypot(next.vx, next.vy));
    if (i % stepsPerSample === 0) samples.push({ t: i * dt, x, y });
  }
  return { samples, speeds, x, y };
}

const { oneWay: DEFAULT_ONE_WAY, ...PATH_DEFAULTS } = MOVING_PLATFORM.DEFAULTS;

describe("readPlatformPath", () => {
  it("reads every property from Tiled", () => {
    const obj = tiledPlatform({
      distanceX: 120,
      distanceY: -48,
      speed: 60,
      pauseMs: 800,
      startDelayMs: 250,
      mode: "loop",
    });
    expect(readPlatformPath(obj)).toEqual({
      distanceX: 120,
      distanceY: -48,
      speed: 60,
      pauseMs: 800,
      startDelayMs: 250,
      mode: "loop",
    });
  });

  it("takes the config default for each missing property", () => {
    expect(readPlatformPath(tiledPlatform({}))).toEqual(PATH_DEFAULTS);
  });

  it("reads properties stored as an object, as Phaser may hand them", () => {
    const obj = {
      ...tiledPlatform({}),
      properties: { distanceY: 64, mode: "LOOP" },
    } as unknown as Phaser.Types.Tilemaps.TiledObject;
    expect(readPlatformPath(obj)).toMatchObject({
      distanceY: 64,
      mode: "loop",
    });
  });

  it("falls back to the default and warns on an invalid value", () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
    const obj = tiledPlatform({
      distanceX: "far",
      speed: 0,
      pauseMs: -1,
      startDelayMs: -10,
      mode: "bounce",
    });
    expect(readPlatformPath(obj)).toEqual(PATH_DEFAULTS);
    expect(warn).toHaveBeenCalledTimes(5);
    warn.mockRestore();
  });
});

describe("readPlatformOneWay", () => {
  it("is one-way without the property", () => {
    expect(DEFAULT_ONE_WAY).toBe(true);
    expect(readPlatformOneWay(tiledPlatform({}))).toBe(true);
  });

  it("reads the property from Tiled", () => {
    expect(readPlatformOneWay(tiledPlatform({ oneWay: false }))).toBe(false);
    expect(readPlatformOneWay(tiledPlatform({ oneWay: true }))).toBe(true);
  });

  it("falls back to the default and warns on a value that is not a bool", () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
    expect(readPlatformOneWay(tiledPlatform({ oneWay: "no" }))).toBe(
      DEFAULT_ONE_WAY,
    );
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });
});

describe("readPlatformImage", () => {
  const MAP = "assets/maps/archive-mvp/map.json";

  it("resolves the image relative to the map", () => {
    const obj = tiledPlatform({ image: "../../misc/platform.png" });
    expect(readPlatformImage(obj, MAP)).toEqual({
      textureKey: "map_image:assets/misc/platform.png",
      path: "assets/misc/platform.png",
    });
  });

  it("is null without an image", () => {
    expect(readPlatformImage(tiledPlatform({}), MAP)).toBeNull();
    expect(readPlatformImage(tiledPlatform({ image: "" }), MAP)).toBeNull();
  });
});

describe("parsePlatformImages", () => {
  const MAP = "assets/maps/archive-mvp/map.json";

  it("lists the images of the moving platforms only", () => {
    const withImage = tiledPlatform({ image: "../../misc/a.png" });
    const other = { ...withImage, type: "Image" };
    const untyped = { ...tiledPlatform({ image: "../../misc/b.png" }) };
    untyped.type = "";
    const layers = [
      { name: "Things", objects: [withImage, other, tiledPlatform({})] },
      // An object without a class takes the layer's name, as a factory does.
      { name: "MovingPlatforms", objects: [untyped] },
    ];
    expect(parsePlatformImages(layers, MAP).map((i) => i.path)).toEqual([
      "assets/misc/a.png",
      "assets/misc/b.png",
    ]);
  });
});

describe("platformTrack", () => {
  it("scales distances and speed to world px", () => {
    const track = platformTrack(path({ distanceY: -20 }), SCALE);
    expect(track).toMatchObject({ dx: 300, dy: -60, speed: 150 });
  });

  it("speeds up at once in pingpong and over the ease distance in loop", () => {
    expect(platformTrack(path(), SCALE).acceleration).toBe(Infinity);
    const loop = platformTrack(path({ mode: "loop" }), SCALE, 10);
    // From rest to 150 px/s over 30 world px.
    expect(loop.acceleration).toBeCloseTo((150 * 150) / (2 * 30));
  });
});

describe("stepPlatform", () => {
  const DT = 1 / 60;

  it("waits the start delay before it moves", () => {
    const { samples } = simulate(path({ startDelayMs: 300 }), DT, 0.5);
    expect(samples[1].x).toBe(0);
    expect(samples[2].x).toBe(0);
    expect(samples[4].x).toBeGreaterThan(0);
  });

  it("moves at its speed and lands exactly on the end point", () => {
    const { samples } = simulate(path(), DT, 2.2);
    // 150 world px/s.
    expect(samples[0].x).toBeCloseTo(15, 5);
    // 300 world px take 2 s. It stays on the end during the pause.
    expect(samples[20].x).toBeCloseTo(300, 5);
    expect(samples[21].x).toBeCloseTo(300, 5);
  });

  it("pauses at the end, then comes back to the start", () => {
    const { samples } = simulate(path({ pauseMs: 500 }), DT, 5);
    const at = (t: number) =>
      samples.find((s) => Math.abs(s.t - t) < 1e-9) ?? samples[0];
    expect(at(2.4).x).toBeCloseTo(300, 5);
    expect(at(3).x).toBeLessThan(300);
    expect(at(4.6).x).toBeCloseTo(0, 5);
  });

  it("never steps past either end", () => {
    const { samples } = simulate(
      path({ distanceX: 37, pauseMs: 0, speed: 333 }),
      DT,
      6,
    );
    for (const s of samples) {
      expect(s.x).toBeGreaterThanOrEqual(-1e-9);
      expect(s.x).toBeLessThanOrEqual(37 * SCALE + 1e-9);
    }
  });

  it("goes full speed at once in pingpong", () => {
    const { speeds } = simulate(path(), DT, 0.1);
    expect(speeds[0]).toBeCloseTo(150);
  });

  it("speeds up and brakes smoothly in loop", () => {
    const { speeds } = simulate(path({ mode: "loop" }), DT, 2.6);
    const top = Math.max(...speeds);
    expect(speeds[0]).toBeLessThan(top / 4);
    expect(top).toBeCloseTo(150);
    // Each step changes the speed by no more than the acceleration allows.
    const track = platformTrack(path({ mode: "loop" }), SCALE);
    for (let i = 1; i < speeds.length; i++) {
      expect(Math.abs(speeds[i] - speeds[i - 1])).toBeLessThanOrEqual(
        track.acceleration * DT + 1e-6,
      );
    }
  });

  it("follows a diagonal path along its direction", () => {
    const { x, y } = simulate(path({ distanceX: 30, distanceY: -40 }), DT, 1.5);
    expect(x).toBeCloseTo(90, 5);
    expect(y).toBeCloseTo(-120, 5);
  });

  it("stays put on a path without distance", () => {
    const { x, y } = simulate(path({ distanceX: 0 }), DT, 1);
    expect(x).toBe(0);
    expect(y).toBe(0);
  });

  it("stays put while held and starts over from rest", () => {
    const track = platformTrack(path({ mode: "loop" }), SCALE);
    const moving = { waitMs: 0, towardEnd: true, speed: 150 };
    const held = stepPlatform(moving, track, 100, DT, true);
    expect(held).toEqual({ state: { ...moving, speed: 0 }, vx: 0, vy: 0 });
    const resumed = stepPlatform(held.state, track, 100, DT, false);
    expect(resumed.vx).toBeCloseTo(track.acceleration * DT);
  });

  it("moves the same with steps at 30 and at 60 per second", () => {
    const p = path({ startDelayMs: 200, pauseMs: 300 });
    const at30 = simulate(p, 1 / 30, 12).samples;
    const at60 = simulate(p, 1 / 60, 12).samples;
    expect(at30.length).toBe(at60.length);
    at30.forEach((s, i) => {
      expect(s.x).toBeCloseTo(at60[i].x, 6);
    });
  });

  it("eases the same with steps at 30 and at 60 per second", () => {
    const p = path({ mode: "loop", startDelayMs: 200, pauseMs: 300 });
    const at30 = simulate(p, 1 / 30, 12).samples;
    const at60 = simulate(p, 1 / 60, 12).samples;
    // Coarser steps change the speed in bigger jumps while it eases.
    at30.forEach((s, i) => {
      expect(Math.abs(s.x - at60[i].x)).toBeLessThan(2);
    });
  });
});

describe("touchesLeadingFace", () => {
  const platform: Box = { left: 100, right: 200, top: 300, bottom: 320 };

  it("finds Marli standing on the top", () => {
    const rider = { left: 140, right: 160, top: 240, bottom: 300 };
    expect(standsOn(rider, platform)).toBe(true);
    expect(standsOn({ ...rider, bottom: 299.5 }, platform)).toBe(true);
    expect(standsOn({ ...rider, top: 230, bottom: 290 }, platform)).toBe(false);
  });

  it("needs her to overlap the top across", () => {
    const rider = { left: 200, right: 220, top: 240, bottom: 300 };
    expect(standsOn(rider, platform)).toBe(false);
  });

  it("finds her against the face it moves toward", () => {
    const onRight = { left: 200, right: 220, top: 280, bottom: 340 };
    expect(touchesLeadingFace(onRight, platform, 1, 0)).toBe(true);
    expect(touchesLeadingFace(onRight, platform, -1, 0)).toBe(false);
    const onLeft = { left: 80, right: 100, top: 280, bottom: 340 };
    expect(touchesLeadingFace(onLeft, platform, -1, 0)).toBe(true);
    const below = { left: 140, right: 160, top: 320, bottom: 380 };
    expect(touchesLeadingFace(below, platform, 0, 1)).toBe(true);
  });
});

describe("stepRide", () => {
  const DT = 1 / 60;
  const platformBox: Box = { left: 100, right: 200, top: 300, bottom: 320 };
  const onTop: Box = { left: 140, right: 160, top: 240, bottom: 300 };
  const inAir: Box = { left: 140, right: 160, top: 200, bottom: 260 };

  function platform(overrides: Partial<RiddenPlatform> = {}): RiddenPlatform {
    return {
      box: platformBox,
      lastVelocityX: 90,
      velocityY: 0,
      oneWay: false,
      previousTop: platformBox.top,
      ...overrides,
    };
  }

  function rider(box: Box, overrides: Partial<Rider> = {}): Rider {
    return {
      box,
      previousBottom: box.bottom,
      blocked: { down: false, left: false, right: false },
      falls: true,
      ...overrides,
    };
  }

  const start: RideState<RiddenPlatform> = { platform: null, momentumX: 0 };

  it("gives her the vertical speed the platform takes next", () => {
    const down = platform({ velocityY: 120 });
    const step = stepRide(start, rider(onTop), [down], DT);
    expect(step.velocityY).toBe(120);
    expect(step.state.platform).toBe(down);
    expect(step.shiftX).toBe(0);

    const up = platform({ velocityY: -120 });
    expect(stepRide(start, rider(onTop), [up], DT).velocityY).toBe(-120);
  });

  it("leaves her alone off the platforms", () => {
    const step = stepRide(start, rider(inAir), [platform()], DT);
    expect(step).toEqual({ state: start, velocityY: null, shiftX: 0 });
  });

  it("keeps the platform's horizontal speed once she leaves it", () => {
    const ridden = platform({ lastVelocityX: -90 });
    const riding = stepRide(start, rider(onTop), [ridden], DT).state;
    const left = stepRide(riding, rider(inAir), [ridden], DT);
    expect(left.state.momentumX).toBe(-90);
    expect(left.shiftX).toBeCloseTo(-90 * DT);
    const later = stepRide(left.state, rider(inAir), [ridden], DT);
    expect(later.shiftX).toBeCloseTo(-90 * DT);
  });

  it("keeps it on the step she leaves, with flags from a step before", () => {
    const ridden = platform();
    const riding = stepRide(start, rider(onTop), [ridden], DT).state;
    const blockedDown = rider(inAir, {
      blocked: { down: true, left: false, right: false },
    });
    expect(stepRide(riding, blockedDown, [ridden], DT).state.momentumX).toBe(
      90,
    );
  });

  it("drops it when she lands", () => {
    const flying = { platform: null, momentumX: 90 };
    const landed = rider(inAir, {
      blocked: { down: true, left: false, right: false },
    });
    const step = stepRide(flying, landed, [], DT);
    expect(step.state.momentumX).toBe(0);
    expect(step.shiftX).toBe(0);
  });

  it("drops it against a wall ahead, not behind", () => {
    const flying = { platform: null, momentumX: 90 };
    const wallAhead = rider(inAir, {
      blocked: { down: false, left: false, right: true },
    });
    expect(stepRide(flying, wallAhead, [], DT).state.momentumX).toBe(0);
    const wallBehind = rider(inAir, {
      blocked: { down: false, left: true, right: false },
    });
    expect(stepRide(flying, wallBehind, [], DT).state.momentumX).toBe(90);
  });

  it("drops it when her gravity turns off, on stairs or in a talk", () => {
    const flying = { platform: null, momentumX: 90 };
    const climbing = rider(inAir, { falls: false });
    expect(stepRide(flying, climbing, [], DT).state.momentumX).toBe(0);
  });

  it("drops it when she lands on another platform", () => {
    const flying = { platform: null, momentumX: 90 };
    const step = stepRide(flying, rider(onTop), [platform()], DT);
    expect(step.state.momentumX).toBe(0);
    expect(step.shiftX).toBe(0);
  });

  it("does not catch her jumping up through a one-way platform", () => {
    const rising = rider(onTop, { previousBottom: onTop.bottom + 20 });
    expect(stepRide(start, rising, [platform({ oneWay: true })], DT)).toEqual({
      state: start,
      velocityY: null,
      shiftX: 0,
    });
    const solid = platform({ velocityY: -120 });
    expect(stepRide(start, rising, [solid], DT).velocityY).toBe(-120);
  });

  it("carries her on a one-way platform she landed on", () => {
    const oneWay = platform({ oneWay: true, velocityY: -120 });
    const landing = rider(onTop, { previousBottom: onTop.bottom - 10 });
    expect(stepRide(start, landing, [oneWay], DT).velocityY).toBe(-120);
    expect(stepRide(start, rider(onTop), [oneWay], DT).velocityY).toBe(-120);
  });

  it("carries her as far in the air at 30 and at 60 steps per second", () => {
    const travel = (dt: number) => {
      let state: RideState<RiddenPlatform> = {
        platform: platform(),
        momentumX: 0,
      };
      let x = 0;
      for (let i = 0; i < Math.round(0.5 / dt); i++) {
        const step = stepRide(state, rider(inAir), [], dt);
        state = step.state;
        x += step.shiftX;
      }
      return x;
    };
    expect(travel(1 / 30)).toBeCloseTo(45);
    expect(travel(1 / 60)).toBeCloseTo(45);
  });
});
