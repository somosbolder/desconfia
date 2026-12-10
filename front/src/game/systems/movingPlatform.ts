// Rules of the moving platforms from Tiled, without Phaser: the properties
// and the image of a `MovingPlatform` object, the speed of each physics step
// along its path and what happens to Marli on top of it.

import type * as Phaser from "phaser";
import { MOVING_PLATFORM } from "../objects/MovingPlatformConfig";
import { TiledUtils } from "../utils/TiledUtils";
import { mapImageTextureKey, resolveMapFilePath } from "./mapImages";
import { tiledObjectType } from "./ObjectLayerProcessor";

export type PlatformMode = "pingpong" | "loop";

const MODES: readonly PlatformMode[] = ["pingpong", "loop"];

/** How a platform moves, as set in Tiled. Distances and speed in map px. */
export interface PlatformPath {
  /** From the start point to the end point. */
  distanceX: number;
  distanceY: number;
  /** Top speed, in px per second. */
  speed: number;
  /** Wait at each end of the path. */
  pauseMs: number;
  /** Wait before the first move. */
  startDelayMs: number;
  /** `pingpong` stops abruptly at each end, `loop` eases in and out. */
  mode: PlatformMode;
}

/** A platform's path in world px. */
export interface PlatformTrack {
  dx: number;
  dy: number;
  speed: number;
  pauseMs: number;
  /** How fast it speeds up and brakes, in px/s². Infinite in `pingpong`. */
  acceleration: number;
}

/** Where a platform is on its path. */
export interface PlatformState {
  /** Wait left before it moves again. */
  waitMs: number;
  /** It heads to the end point, or back to the start. */
  towardEnd: boolean;
  /** Its speed along the path in the last step, in world px/s. */
  speed: number;
}

/** An axis-aligned box in world px, as an Arcade body gives it. */
export interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** Closer than this to an end, in world px, the platform has arrived. */
const ARRIVAL_TOLERANCE = 0.01;

/** A wait shorter than this, in ms, is over. Steps leave rounding behind. */
const WAIT_TOLERANCE = 1e-6;

/**
 * The path of a `MovingPlatform` object. A property it leaves out, or one
 * that is not a valid value, takes the default from `MOVING_PLATFORM`.
 */
export function readPlatformPath(
  obj: Phaser.Types.Tilemaps.TiledObject,
): PlatformPath {
  const defaults = MOVING_PLATFORM.DEFAULTS;
  const number = (
    name: keyof typeof defaults,
    fallback: number,
    valid: (value: number) => boolean,
  ): number => {
    const raw = TiledUtils.getProperty(obj, name);
    if (raw === undefined) return fallback;
    const value = Number(raw);
    if (Number.isFinite(value) && valid(value)) return value;
    console.warn(
      `[MovingPlatform] "${obj.name}" has an invalid ${name}: ${String(raw)}`,
    );
    return fallback;
  };

  const rawMode = TiledUtils.getProperty(obj, "mode");
  const mode = MODES.find((m) => m === String(rawMode).toLowerCase());
  if (rawMode !== undefined && !mode) {
    console.warn(
      `[MovingPlatform] "${obj.name}" has an invalid mode: ${String(rawMode)}`,
    );
  }

  const any = () => true;
  const notNegative = (value: number) => value >= 0;
  return {
    distanceX: number("distanceX", defaults.distanceX, any),
    distanceY: number("distanceY", defaults.distanceY, any),
    speed: number("speed", defaults.speed, (value) => value > 0),
    pauseMs: number("pauseMs", defaults.pauseMs, notNegative),
    startDelayMs: number("startDelayMs", defaults.startDelayMs, notNegative),
    mode: mode ?? defaults.mode,
  };
}

/**
 * A `MovingPlatform` object collides only on its top, unless its `oneWay`
 * property is false. A value that is not a bool takes the default.
 */
export function readPlatformOneWay(
  obj: Phaser.Types.Tilemaps.TiledObject,
): boolean {
  const fallback = MOVING_PLATFORM.DEFAULTS.oneWay;
  const raw = TiledUtils.getProperty(obj, "oneWay");
  if (raw === undefined) return fallback;
  if (typeof raw === "boolean") return raw;
  console.warn(
    `[MovingPlatform] "${obj.name}" has an invalid oneWay: ${String(raw)}`,
  );
  return fallback;
}

/** The image a platform shows, from its `image` file property. */
export interface PlatformImage {
  textureKey: string;
  /** Path under `assets/`, ready for `this.load.image`. */
  path: string;
}

/**
 * The image of a `MovingPlatform` object, or null without one. Tiled writes
 * the property relative to the map at `mapPath`.
 */
export function readPlatformImage(
  obj: Phaser.Types.Tilemaps.TiledObject,
  mapPath: string,
): PlatformImage | null {
  const image = TiledUtils.getProperty(obj, "image");
  if (typeof image !== "string" || image === "") return null;
  const path = resolveMapFilePath(mapPath, image);
  return { textureKey: mapImageTextureKey(path), path };
}

/** The images of the map's `MovingPlatform` objects, for the preload. */
export function parsePlatformImages(
  layers: Iterable<{
    name?: string;
    objects?: Phaser.Types.Tilemaps.TiledObject[];
  }>,
  mapPath: string,
): PlatformImage[] {
  const type = MOVING_PLATFORM.TYPE.toLowerCase();
  const images: PlatformImage[] = [];
  for (const layer of layers) {
    for (const obj of layer.objects ?? []) {
      if (tiledObjectType(obj, layer.name ?? "") !== type) continue;
      const image = readPlatformImage(obj, mapPath);
      if (image) images.push(image);
    }
  }
  return images;
}

/**
 * The path in world px, for a map drawn at `scale`. In `loop` the platform
 * reaches full speed over `easeDistance` map px.
 */
export function platformTrack(
  path: PlatformPath,
  scale: number,
  easeDistance: number = MOVING_PLATFORM.EASE_DISTANCE,
): PlatformTrack {
  const speed = path.speed * scale;
  return {
    dx: path.distanceX * scale,
    dy: path.distanceY * scale,
    speed,
    pauseMs: path.pauseMs,
    acceleration:
      path.mode === "loop"
        ? (speed * speed) / (2 * easeDistance * scale)
        : Infinity,
  };
}

/** A platform at its start point, waiting out its start delay. */
export function initialPlatformState(path: PlatformPath): PlatformState {
  return { waitMs: path.startDelayMs, towardEnd: true, speed: 0 };
}

/** The direction it heads in, as the sign on each axis. */
export function platformHeading(
  state: PlatformState,
  track: PlatformTrack,
): { x: number; y: number } {
  const sign = state.towardEnd ? 1 : -1;
  return { x: Math.sign(track.dx) * sign, y: Math.sign(track.dy) * sign };
}

/**
 * The platform's velocity for the next physics step of `dt` seconds, and its
 * state after it. `travelled` is how far it stands from its start point
 * along the path, in world px. A `held` platform stays put and starts over
 * from rest. It lands on each end exactly, then waits `pauseMs` and turns.
 */
export function stepPlatform(
  state: PlatformState,
  track: PlatformTrack,
  travelled: number,
  dt: number,
  held: boolean,
): { state: PlatformState; vx: number; vy: number } {
  const length = Math.hypot(track.dx, track.dy);
  if (length < ARRIVAL_TOLERANCE || held) {
    return { state: { ...state, speed: 0 }, vx: 0, vy: 0 };
  }
  if (state.waitMs > WAIT_TOLERANCE) {
    const waitMs = Math.max(0, state.waitMs - dt * 1000);
    return { state: { ...state, waitMs }, vx: 0, vy: 0 };
  }

  const remaining = Math.max(
    0,
    state.towardEnd ? length - travelled : travelled,
  );
  if (remaining < ARRIVAL_TOLERANCE) {
    // It turns on the step it lands, so this step already counts toward
    // the pause, or moves it off at once without one.
    return stepPlatform(
      { waitMs: track.pauseMs, towardEnd: !state.towardEnd, speed: 0 },
      track,
      travelled,
      dt,
      held,
    );
  }

  // Speeds up from the last step, brakes to stop on the end, and never
  // steps past it. With an infinite acceleration only the top speed and the
  // last term count.
  const speed = Math.min(
    track.speed,
    state.speed + track.acceleration * dt,
    brakingSpeed(track.acceleration, remaining, dt),
    remaining / dt,
  );
  const sign = state.towardEnd ? 1 : -1;
  return {
    state: { ...state, speed },
    vx: (sign * speed * track.dx) / length,
    vy: (sign * speed * track.dy) / length,
  };
}

/**
 * The top speed from which steps of `dt` seconds, each `acceleration * dt`
 * slower than the one before, cover `remaining` px by the time they stop.
 */
function brakingSpeed(
  acceleration: number,
  remaining: number,
  dt: number,
): number {
  if (!Number.isFinite(acceleration)) return Infinity;
  const half = (acceleration * dt) / 2;
  return Math.sqrt(half * half + 2 * acceleration * remaining) - half;
}

/** How far `offset` from the start point lies along the track. */
export function travelledAlong(
  track: PlatformTrack,
  offsetX: number,
  offsetY: number,
): number {
  const length = Math.hypot(track.dx, track.dy);
  if (length === 0) return 0;
  return (offsetX * track.dx + offsetY * track.dy) / length;
}

/** `rider`'s feet rest on `platform`'s top, with the two overlapping across. */
export function standsOn(
  rider: Box,
  platform: Box,
  tolerance: number = MOVING_PLATFORM.STAND_TOLERANCE,
): boolean {
  return touchesLeadingFace(rider, platform, 0, -1, tolerance);
}

/**
 * `rider` touches the face of `platform` that leads its motion, with the
 * heading as the sign on each axis.
 */
export function touchesLeadingFace(
  rider: Box,
  platform: Box,
  headingX: number,
  headingY: number,
  tolerance: number = MOVING_PLATFORM.STAND_TOLERANCE,
): boolean {
  const acrossX = rider.right > platform.left && rider.left < platform.right;
  const acrossY = rider.bottom > platform.top && rider.top < platform.bottom;
  const near = (a: number, b: number) => Math.abs(a - b) <= tolerance;
  return (
    (headingX > 0 && acrossY && near(rider.left, platform.right)) ||
    (headingX < 0 && acrossY && near(rider.right, platform.left)) ||
    (headingY < 0 && acrossX && near(rider.bottom, platform.top)) ||
    (headingY > 0 && acrossX && near(rider.top, platform.bottom))
  );
}

/** What the ride needs from a platform after a physics step. */
export interface RiddenPlatform {
  box: Box;
  /** Its horizontal speed in the step that just ran, in world px/s. */
  lastVelocityX: number;
  /** Its vertical speed for the next step, in world px/s. */
  velocityY: number;
  /** It collides only on its top, so Marli can pass up through it. */
  oneWay: boolean;
  /** Its top before the step that just ran, in world px. */
  previousTop: number;
}

/** Marli after a physics step. */
export interface Rider {
  box: Box;
  /** Her feet before the step that just ran, in world px. */
  previousBottom: number;
  /** What stopped her during the frame so far. */
  blocked: { down: boolean; left: boolean; right: boolean };
  /** Gravity pulls her. It is off while she climbs or talks. */
  falls: boolean;
}

/**
 * `rider` stands on `platform`. On a one-way platform her feet also started
 * the step on or over its top, so a jump up through it that ends level with
 * its top does not count.
 */
function ridesOn(
  rider: Rider,
  platform: RiddenPlatform,
  tolerance: number = MOVING_PLATFORM.STAND_TOLERANCE,
): boolean {
  if (!standsOn(rider.box, platform.box, tolerance)) return false;
  return (
    !platform.oneWay || rider.previousBottom <= platform.previousTop + tolerance
  );
}

export interface RideState<P extends RiddenPlatform> {
  /** The platform under her feet after the last step, or null. */
  platform: P | null;
  /** The speed she keeps from the platform she left, in world px/s. */
  momentumX: number;
}

/**
 * Marli on the platforms after a physics step of `dt` seconds. On top of
 * one, she takes its vertical speed for the next step, so she neither
 * floats when it goes down nor hops when it stops. Arcade carries her along
 * its horizontal moves. Once she leaves it, by a jump or off its edge, she
 * keeps its horizontal speed in `shiftX` until she lands or hits a wall.
 */
export function stepRide<P extends RiddenPlatform>(
  state: RideState<P>,
  rider: Rider,
  platforms: readonly P[],
  dt: number,
): { state: RideState<P>; velocityY: number | null; shiftX: number } {
  const platform = platforms.find((p) => ridesOn(rider, p)) ?? null;
  if (platform) {
    return {
      state: { platform, momentumX: 0 },
      velocityY: platform.velocityY,
      shiftX: 0,
    };
  }

  const leaving = state.platform !== null;
  let momentumX = state.platform?.lastVelocityX ?? state.momentumX;
  // The flags add up over a frame, so on the step she leaves they may
  // still hold the platform under her from a step before.
  if (!leaving && (rider.blocked.down || !rider.falls)) momentumX = 0;
  if (
    (momentumX < 0 && rider.blocked.left) ||
    (momentumX > 0 && rider.blocked.right)
  ) {
    momentumX = 0;
  }
  return {
    state: { platform: null, momentumX },
    velocityY: null,
    shiftX: momentumX * dt,
  };
}
