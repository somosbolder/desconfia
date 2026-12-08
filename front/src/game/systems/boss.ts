// Rules of a floor's boss, without Phaser: the paths it follows from the
// map's BossPathPattern layers, the random order of each turn, where it is
// along them, and the fight with the switches that fire the lasers.

import type { FloorContent } from "../data/FloorContent";
import { BOSS } from "../objects/BossConfig";
import type { Box } from "./laser";

export interface Point {
  x: number;
  y: number;
}

/** One path of the boss, in world px. */
export interface BossPattern {
  /** The layer it comes from, e.g. "BossPathPattern1". */
  name: string;
  /** In order. A closed path ends on its first point again. */
  points: Point[];
}

/** What the patterns need from a Tiled object. */
interface TiledShape {
  x?: number;
  y?: number;
  polygon?: readonly Point[];
  polyline?: readonly Point[];
}

/** What the patterns need from a Tiled object layer. */
interface TiledShapeLayer {
  name: string;
  objects?: readonly TiledShape[];
}

/** The number after `prefix` in a layer's name, or null when it has none. */
function patternNumber(layerName: string, prefix: string): number | null {
  if (!layerName.startsWith(prefix)) return null;
  const rest = layerName.slice(prefix.length);
  return /^\d+$/.test(rest) ? Number(rest) : null;
}

function samePoint(a: Point, b: Point): boolean {
  return a.x === b.x && a.y === b.y;
}

function pathLength(points: readonly Point[]): number {
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    length += Math.hypot(
      points[i].x - points[i - 1].x,
      points[i].y - points[i - 1].y,
    );
  }
  return length;
}

/**
 * The boss paths of the map, in world px for a map drawn at `scale`, from
 * its object layers named `prefix` and a number, in the order of that
 * number. A layer's first polygon or polyline is the path. Tiled stores its
 * points relative to the object. A polygon closes back on its first point,
 * and a polyline ends on its last. The layer is found by name, so the
 * object needs no name or class. A layer without a shape that goes
 * anywhere is skipped with a warning.
 */
export function readBossPatterns(
  layers: Iterable<TiledShapeLayer>,
  scale: number,
  prefix: string = BOSS.PATTERN_LAYER_PREFIX,
): BossPattern[] {
  const found: { order: number; pattern: BossPattern }[] = [];
  for (const layer of layers) {
    const order = patternNumber(layer.name, prefix);
    if (order === null) continue;

    const shape = layer.objects?.find(
      (obj) =>
        (obj.polygon?.length ?? 0) > 1 || (obj.polyline?.length ?? 0) > 1,
    );
    const closed = (shape?.polygon?.length ?? 0) > 1;
    const raw = (closed ? shape?.polygon : shape?.polyline) ?? [];
    const points = raw.map((point) => ({
      x: ((shape?.x ?? 0) + point.x) * scale,
      y: ((shape?.y ?? 0) + point.y) * scale,
    }));
    const first = points[0];
    const last = points[points.length - 1];
    if (closed && first && last && !samePoint(first, last)) {
      points.push({ ...first });
    }
    if (pathLength(points) === 0) {
      console.warn(
        `[Boss] Layer "${layer.name}" has no polygon or polyline the boss can follow`,
      );
      continue;
    }
    found.push({ order, pattern: { name: layer.name, points } });
  }
  return found.sort((a, b) => a.order - b.order).map(({ pattern }) => pattern);
}

/** The numbers from 0 to `count - 1`, every order as likely (Fisher-Yates). */
export function shuffledOrder(
  count: number,
  random: () => number = Math.random,
): number[] {
  const order = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(random() * (i + 1)));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/**
 * Where the boss is along its paths. Each turn runs every pattern once, in
 * an order drawn as the turn starts. A pattern that starts away from where
 * the boss stands is joined by a straight line.
 */
export class BossRoute {
  private readonly patterns: readonly BossPattern[];
  private readonly random: () => number;
  /** The patterns of the turn still to run, by index. */
  private turn: number[] = [];
  private path: Point[] = [];
  /** The point of `path` the boss left last. */
  private segment = 0;
  /** How far past that point it is. */
  private along = 0;
  private current = 0;

  constructor(
    patterns: readonly BossPattern[],
    random: () => number = Math.random,
  ) {
    if (patterns.length === 0) {
      throw new Error("[Boss] A route needs at least one pattern");
    }
    this.patterns = patterns;
    this.random = random;
    this.takeNextPattern(null);
  }

  /** The pattern it is on. */
  get pattern(): BossPattern {
    return this.patterns[this.current];
  }

  /** Where it is now. */
  position(): Point {
    const from = this.path[this.segment];
    const to = this.path[this.segment + 1];
    if (!to) return { ...from };
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    if (length === 0) return { ...from };
    const t = this.along / length;
    return {
      x: from.x + (to.x - from.x) * t,
      y: from.y + (to.y - from.y) * t,
    };
  }

  /** Moves `distance` along the paths, turn after turn, and returns where. */
  advance(distance: number): Point {
    let left = distance;
    while (left > 0) {
      const from = this.path[this.segment];
      const to = this.path[this.segment + 1];
      if (!to) {
        this.takeNextPattern(from);
        continue;
      }
      const remaining = Math.hypot(to.x - from.x, to.y - from.y) - this.along;
      if (left < remaining) {
        this.along += left;
        left = 0;
      } else {
        left -= remaining;
        this.segment += 1;
        this.along = 0;
      }
    }
    return this.position();
  }

  /**
   * Starts the next pattern of the turn, drawing a new turn once the last
   * one ran out. From `here`, a pattern that starts elsewhere opens with a
   * straight line to its start.
   */
  private takeNextPattern(here: Point | null) {
    if (this.turn.length === 0) {
      this.turn = shuffledOrder(this.patterns.length, this.random);
    }
    this.current = this.turn.shift() ?? 0;
    const points = this.patterns[this.current].points;
    this.path =
      here && !samePoint(here, points[0]) ? [here, ...points] : [...points];
    this.segment = 0;
    this.along = 0;
  }
}

export type BossFightState = "waiting" | "fighting" | "over";

/** The switch whose laser is on, and whether that shot hit the boss yet. */
export interface BossShot {
  switch: number;
  hit: boolean;
}

/**
 * The fight, without its art. One switch answers at a time, the first one
 * first. Firing it locks it until its shot ends, and then the next one
 * answers, round the list. A shot hits the boss once at most. The last hit
 * beats the boss and locks every switch.
 */
export class BossFight {
  state: BossFightState = "waiting";
  health: number;
  /** Index of the switch that answers E, or null. */
  unlocked: number | null = null;
  shot: BossShot | null = null;
  /** Whether the hits beat the boss, as opposed to the floor ending the fight. */
  beaten = false;

  constructor(
    private readonly switchCount: number,
    readonly maxHealth: number,
  ) {
    this.health = maxHealth;
  }

  /** The boss shows up: the first switch answers. False once begun. */
  begin(): boolean {
    if (this.state !== "waiting") return false;
    this.state = "fighting";
    this.unlocked = 0;
    return true;
  }

  /** Fires the switch at `index`. Only the one that answers fires. */
  fire(index: number): boolean {
    if (this.state !== "fighting" || this.unlocked !== index || this.shot) {
      return false;
    }
    this.unlocked = null;
    this.shot = { switch: index, hit: false };
    return true;
  }

  /**
   * The laser of the shot turned off. Returns the switch that answers now,
   * or null once the fight is over.
   */
  endShot(): number | null {
    const shot = this.shot;
    if (!shot) return null;
    this.shot = null;
    if (this.state !== "fighting") return null;
    this.unlocked = (shot.switch + 1) % this.switchCount;
    return this.unlocked;
  }

  /** The beam of the shot crossed the boss. Returns whether it counted. */
  hit(): boolean {
    const shot = this.shot;
    if (this.state !== "fighting" || !shot || shot.hit) return false;
    shot.hit = true;
    this.health -= 1;
    if (this.health <= 0) {
      this.health = 0;
      this.beaten = true;
      this.finish();
    }
    return true;
  }

  /** Ends the fight: no switch answers again. */
  finish() {
    this.state = "over";
    this.unlocked = null;
  }
}

/**
 * The box of the boss's art centered on `x`, `y`, `width` by `height`, less
 * `inset` of its size on each side.
 */
export function bossBox(
  x: number,
  y: number,
  width: number,
  height: number,
  inset = 0,
): Box {
  const halfWidth = width * (0.5 - inset);
  const halfHeight = height * (0.5 - inset);
  return {
    left: x - halfWidth,
    right: x + halfWidth,
    top: y - halfHeight,
    bottom: y + halfHeight,
  };
}

/** Tiled names of the switches a boss of the level fires its lasers with. */
export function bossSwitchNames(
  contents: readonly Pick<FloorContent, "boss">[],
): Set<string> {
  return new Set(
    contents.flatMap(
      (content) => content.boss?.switches.map((entry) => entry.switch) ?? [],
    ),
  );
}

/** The first object of class `type` named `name`, in any of the layers. */
export function namedObject<T extends { name?: string; type?: string }>(
  layers: Iterable<{ objects?: readonly T[] }>,
  name: string,
  type: string,
): T | undefined {
  for (const layer of layers) {
    const obj = layer.objects?.find(
      (entry) => entry.name === name && entry.type === type,
    );
    if (obj) return obj;
  }
  return undefined;
}
