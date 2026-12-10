// Rules of the lasers from Tiled, without Phaser: the properties of a
// `Laser` object, its cycle of on and off, the area of its beam, how its
// canon and receptor sit, where Marli respawns and which laser hits her.

import type * as Phaser from "phaser";
import { LASER } from "../objects/LaserConfig";
import { TiledUtils } from "../utils/TiledUtils";

export type LaserDirection = "up" | "down" | "left" | "right";

const DIRECTIONS: readonly LaserDirection[] = ["up", "down", "left", "right"];

/** The step along the beam for each direction, on screen axes. */
export const DIRECTION_VECTORS = {
  right: { x: 1, y: 0 },
  left: { x: -1, y: 0 },
  down: { x: 0, y: 1 },
  up: { x: 0, y: -1 },
} as const satisfies Record<LaserDirection, { x: number; y: number }>;

/** How a laser behaves, as set in Tiled. Times in ms, the range in map px. */
export interface LaserSettings {
  onMs: number;
  offMs: number;
  /** When it first turns on, to set neighbouring lasers apart. */
  startOffsetMs: number;
  /** The warning before each turn on. Zero turns the warning off. */
  warningMs: number;
  direction: LaserDirection;
  range: number;
  /** A receptor at the end of the beam. */
  receptor: boolean;
}

export type LaserPhase = "off" | "warning" | "on";

/** An axis-aligned box, as an Arcade body gives it. */
export interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/**
 * The settings of a `Laser` object. A property it leaves out, or one that
 * is not a valid value, takes the default from `LASER`.
 */
export function readLaserSettings(
  obj: Phaser.Types.Tilemaps.TiledObject,
): LaserSettings {
  const defaults = LASER.DEFAULTS;
  const warn = (name: string, raw: unknown) =>
    console.warn(
      `[Laser] "${obj.name}" has an invalid ${name}: ${String(raw)}`,
    );
  const number = (
    name: Exclude<keyof typeof defaults, "direction" | "receptor">,
    valid: (value: number) => boolean,
  ): number => {
    const raw = TiledUtils.getProperty(obj, name);
    if (raw === undefined) return defaults[name];
    const value = Number(raw);
    if (Number.isFinite(value) && valid(value)) return value;
    warn(name, raw);
    return defaults[name];
  };

  const rawDirection = TiledUtils.getProperty(obj, "direction");
  const direction = DIRECTIONS.find(
    (d) => d === String(rawDirection).toLowerCase(),
  );
  if (rawDirection !== undefined && !direction) {
    warn("direction", rawDirection);
  }

  const rawReceptor = TiledUtils.getProperty(obj, "receptor");
  if (rawReceptor !== undefined && typeof rawReceptor !== "boolean") {
    warn("receptor", rawReceptor);
  }

  const positive = (value: number) => value > 0;
  const notNegative = (value: number) => value >= 0;
  return {
    onMs: number("onMs", positive),
    offMs: number("offMs", notNegative),
    startOffsetMs: number("startOffsetMs", notNegative),
    warningMs: number("warningMs", notNegative),
    direction: direction ?? defaults.direction,
    range: number("range", positive),
    receptor:
      typeof rawReceptor === "boolean" ? rawReceptor : defaults.receptor,
  };
}

/** How a laser's image sits on its beam. */
export interface LaserSprite {
  /** The image, from `LASER.SPRITES`. */
  sprite: keyof typeof LASER.SPRITES;
  /** The point of the image, once flipped, that sits on the beam. */
  originX: number;
  originY: number;
  flipX: boolean;
  flipY: boolean;
}

/**
 * The canon and the receptor of a laser that fires toward `direction`. The
 * canon sits behind the emitter, its muzzle on it. The receptor sits past
 * the end of the beam, its face on the end. Both center on the beam's line.
 * Lasers to the left and up mirror the art for right and down.
 */
export function laserSprites(direction: LaserDirection): {
  canon: LaserSprite;
  receptor: LaserSprite;
} {
  const along = DIRECTION_VECTORS[direction];
  const horizontal = along.y === 0;
  const flipX = direction === "left";
  const flipY = direction === "up";
  return {
    canon: {
      sprite: horizontal ? "CANON_RIGHT" : "CANON_DOWN",
      originX: 0.5 + along.x / 2,
      originY: 0.5 + along.y / 2,
      flipX,
      flipY,
    },
    receptor: {
      sprite: horizontal ? "RECEPTOR_LEFT" : "RECEPTOR_UP",
      originX: 0.5 - along.x / 2,
      originY: 0.5 - along.y / 2,
      flipX,
      flipY,
    },
  };
}

/**
 * Where a laser is in its cycle, `elapsedMs` of game time after the level
 * started. It stays off until `startOffsetMs`, then repeats `onMs` on and
 * `offMs` off. The warning takes the last `warningMs` before each turn on.
 */
export function laserPhase(
  elapsedMs: number,
  settings: Pick<
    LaserSettings,
    "onMs" | "offMs" | "startOffsetMs" | "warningMs"
  >,
): LaserPhase {
  const { onMs, offMs, startOffsetMs, warningMs } = settings;
  const sinceStart = elapsedMs - startOffsetMs;
  let untilOn: number;
  if (sinceStart < 0) {
    untilOn = -sinceStart;
  } else {
    const inCycle = sinceStart % (onMs + offMs);
    if (inCycle < onMs) return "on";
    untilOn = onMs + offMs - inCycle;
  }
  return warningMs > 0 && untilOn <= warningMs ? "warning" : "off";
}

/**
 * Where a laser that a switch fires is, `elapsedMs` of game time after the
 * level started: on until `onUntilMs`, off otherwise. It never warns.
 */
export function firedPhase(elapsedMs: number, onUntilMs: number): LaserPhase {
  return elapsedMs < onUntilMs ? "on" : "off";
}

/**
 * The area of a beam that leaves the emitter at `x`, `y` toward
 * `direction`, `range` long and `thickness` wide, in the same units.
 */
export function beamBox(
  x: number,
  y: number,
  direction: LaserDirection,
  range: number,
  thickness: number,
): Box {
  const half = thickness / 2;
  switch (direction) {
    case "right":
      return { left: x, right: x + range, top: y - half, bottom: y + half };
    case "left":
      return { left: x - range, right: x, top: y - half, bottom: y + half };
    case "down":
      return { left: x - half, right: x + half, top: y, bottom: y + range };
    case "up":
      return { left: x - half, right: x + half, top: y - range, bottom: y };
  }
}

/**
 * Sideways offsets of a crackling beam `length` long, for points `step`
 * apart from the emitter to the end. Both ends sit on the beam's line, and
 * the points between swing up to `amplitude` to either side.
 */
export function crackleOffsets(
  length: number,
  step: number,
  amplitude: number,
  random: () => number = Math.random,
): number[] {
  const count = Math.max(1, Math.ceil(length / step));
  return Array.from({ length: count + 1 }, (_, i) =>
    i === 0 || i === count ? 0 : (random() * 2 - 1) * amplitude,
  );
}

/** The two boxes share some area. Touching edges do not count. */
export function boxesOverlap(a: Box, b: Box): boolean {
  return (
    a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
  );
}

/**
 * The Tiled id of the object a laser's `respawnPoint` points to, or null.
 * Tiled writes 0 for an object property left empty.
 */
export function respawnPointId(
  obj: Phaser.Types.Tilemaps.TiledObject,
): number | null {
  const raw = TiledUtils.getProperty(obj, "respawnPoint");
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

/**
 * Where Marli respawns after a laser hit, in world px for a map drawn at
 * `scale`: the object with `pointId`, or `fallback` without one or when no
 * object has that id.
 */
export function respawnPosition(
  pointId: number | null,
  layers: Iterable<{ objects?: Phaser.Types.Tilemaps.TiledObject[] }>,
  scale: number,
  fallback: { x: number; y: number },
): { x: number; y: number } {
  if (pointId === null) return fallback;
  for (const layer of layers) {
    const point = layer.objects?.find((obj) => obj.id === pointId);
    if (point) return { x: (point.x ?? 0) * scale, y: (point.y ?? 0) * scale };
  }
  console.warn(`[Laser] No Tiled object has the respawnPoint id ${pointId}`);
  return fallback;
}

/** What the hit check needs from a laser. */
export interface LaserHitArea {
  phase: LaserPhase;
  beam: Box;
}

/**
 * The first laser that hits Marli in this frame, or null. A beam hits only
 * while on and only across its area. Nothing hits her while she cannot
 * move or while a hit is already taking her back.
 */
export function laserHitting<L extends LaserHitArea>(
  lasers: readonly L[],
  player: Box,
  canBeHit: boolean,
  respawning: boolean,
): L | null {
  if (!canBeHit || respawning) return null;
  return (
    lasers.find(
      (laser) => laser.phase === "on" && boxesOverlap(laser.beam, player),
    ) ?? null
  );
}
