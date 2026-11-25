import {
  AI_TOKEN_SHEET,
  AI_TOKEN_TILED_TYPE,
} from "../constants/AiTokenConfig";

// Pure helpers of the AI tokens: where the map puts them, when Marli touches
// one, which floor a point is on and what an elevator asks before it goes up.
// No Phaser runtime, so the tests run them as they are.

/** A box in world px. The Arcade body of the player fits it as it is. */
export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** A token as the map places it: the coin's bottom center, in world px. */
export interface TokenSpot {
  /** Tiled object id. */
  id: number;
  /** Tiled name, or the id when the object has none. */
  name: string;
  x: number;
  y: number;
}

/** The floor line a floor stands on, in the units of the points it sorts. */
export interface FloorLine {
  floor: number;
  floorY: number;
}

interface TiledTokenObject {
  id?: number;
  name?: string;
  type?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  gid?: number;
}

/**
 * Every object of class `Token` on the map, in Tiled order. A point stands
 * where it is. A rectangle stands on the middle of its bottom edge, and a
 * tile object, whose y is already its bottom, on the middle of its width.
 */
export function parseTokenSpots(
  layers: readonly { objects: readonly TiledTokenObject[] }[],
  scale: number,
): TokenSpot[] {
  return layers.flatMap((layer) =>
    layer.objects.flatMap((obj) => {
      if (obj.type !== AI_TOKEN_TILED_TYPE) return [];
      if (obj.x === undefined || obj.y === undefined) return [];
      const id = obj.id ?? 0;
      const width = obj.width ?? 0;
      const height = obj.gid === undefined ? (obj.height ?? 0) : 0;
      return [
        {
          id,
          name: obj.name || String(id),
          x: (obj.x + width / 2) * scale,
          y: (obj.y + height) * scale,
        },
      ];
    }),
  );
}

/**
 * The part of the coin that counts as touched: its art drawn at `scale`,
 * less `insetTexels` on each side, so a corner of the art does not count.
 */
export function coinHitbox(
  spot: TokenSpot,
  scale: number,
  insetTexels: number,
): Rect {
  const halfWidth = (AI_TOKEN_SHEET.frameWidth / 2 - insetTexels) * scale;
  return {
    left: spot.x - halfWidth,
    right: spot.x + halfWidth,
    top: spot.y - (AI_TOKEN_SHEET.frameHeight - insetTexels) * scale,
    bottom: spot.y - insetTexels * scale,
  };
}

/** Whether two boxes overlap. Boxes that only share an edge do not. */
export function touches(a: Rect, b: Rect): boolean {
  return (
    a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
  );
}

/**
 * One floor line per floor, from the elevators that stand on it. The first
 * elevator of a floor gives its line.
 */
export function floorLines(
  elevators: readonly { floor?: number; floorY: number }[],
): FloorLine[] {
  const lines = new Map<number, number>();
  for (const { floor, floorY } of elevators) {
    if (floor !== undefined && !lines.has(floor)) lines.set(floor, floorY);
  }
  return [...lines].map(([floor, floorY]) => ({ floor, floorY }));
}

/**
 * The floor a point is on: the first floor line at or below it. Undefined
 * below the lowest line.
 */
export function floorOf(
  y: number,
  lines: readonly FloorLine[],
): number | undefined {
  let found: FloorLine | undefined;
  for (const line of lines) {
    if (line.floorY >= y && (!found || line.floorY < found.floorY)) {
      found = line;
    }
  }
  return found?.floor;
}

/** How many tokens lie on `floor` or below it. */
export function tokensUpTo(
  spots: readonly TokenSpot[],
  lines: readonly FloorLine[],
  floor: number,
): number {
  return spots.filter((spot) => {
    const on = floorOf(spot.y, lines);
    return on !== undefined && on <= floor;
  }).length;
}

/**
 * Tokens an elevator asks before it goes from one floor to another: the
 * cost of the floor it goes up into. Going down, or into a floor without a
 * cost, asks nothing.
 */
export function tokensAsked(
  fromFloor: number | undefined,
  toFloor: number | undefined,
  targetCost: number | undefined,
): number {
  if (fromFloor === undefined || toFloor === undefined) return 0;
  if (targetCost === undefined || toFloor <= fromFloor) return 0;
  return targetCost;
}

/** An elevator up that asks for tokens, by the floors it joins. */
export interface GateFloors {
  fromFloor?: number;
  toFloor?: number;
  required: number;
}

/**
 * Tokens still missing for the elevator up from `floor`, and the floor it
 * goes to. Null off the floors, or when no elevator up from `floor` asks
 * for more than `collected`.
 */
export function tokenShortfall(
  gates: readonly GateFloors[],
  floor: number | null,
  collected: number,
): { missing: number; toFloor: number } | null {
  for (const { fromFloor, toFloor, required } of gates) {
    if (floor === null || fromFloor !== floor || toFloor === undefined) {
      continue;
    }
    if (collected < required) return { missing: required - collected, toFloor };
  }
  return null;
}

/** What the elevator label reads. Past the cost, it stops counting. */
export function gateLabelText(collected: number, required: number): string {
  return `x ${Math.min(collected, required)}/${required}`;
}
