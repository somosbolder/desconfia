import type { FloorVariant } from "../data/FloorContent";

const SWITCH_TEXTURE_PREFIX = "switch_";

/** Color of a switch from its Tiled `texture` property: "switch_blue" → "blue". */
export function switchColor(texture: string): string {
  return texture.startsWith(SWITCH_TEXTURE_PREFIX)
    ? texture.slice(SWITCH_TEXTURE_PREFIX.length)
    : texture;
}

/** Spritesheet a switch uses: it turns green if right, red if wrong. */
export function switchSheet(color: string, correct: boolean): string {
  return `${SWITCH_TEXTURE_PREFIX}${color}_to_${correct ? "green" : "red"}`;
}

/** Layer drawn over a charger with its Tiled `mark`: "folder" → "charger_mark_folder". */
export function chargerMarkTexture(mark: string): string {
  return `charger_mark_${mark}`;
}

/** Tiled classes a floor puzzle reads, each tied to a terminal by `placeholder_id`. */
export const FLOOR_OBJECT_TYPES = ["Switch", "Charger", "Chip", "HologramSpot"];

interface FloorObject {
  name?: string;
  type: string;
  properties?: { name: string; value: unknown }[];
}

/**
 * Floor objects that no puzzle will pick up: their `placeholder_id` is
 * missing or names none of `terminals`. The game skips them, so the floor
 * looks empty without saying why.
 */
export function unclaimedFloorObjects<T extends FloorObject>(
  objects: readonly T[],
  terminals: readonly string[],
): T[] {
  return objects.filter((obj) => {
    if (!FLOOR_OBJECT_TYPES.includes(obj.type)) return false;
    const terminal = obj.properties?.find(
      (p) => p.name === "placeholder_id",
    )?.value;
    return typeof terminal !== "string" || !terminals.includes(terminal);
  });
}

/** Texture of a chip from its Tiled `mark`: "clock" → "ic_chip_clock". */
export function chipTexture(mark: string): string {
  return `ic_chip_${mark}`;
}

// The dark socket in the art of the charger that takes a chip, in art pixels,
// measured from the bottom center of the base: 27px right of it, its floor 4px
// up. It is 8px wide, as wide as a chip's body, so the pins rest on its frame.
const SLOT_OFFSET_X = 27;
const SLOT_OFFSET_BOTTOM = 4;
const SLOT_HEIGHT = 20;

export interface ChipSlot {
  /** Center of the socket. */
  x: number;
  /** Floor of the socket, where a chip's bottom rests. */
  bottom: number;
  height: number;
}

/**
 * Where the socket is for a charger standing at (x, y), the bottom center of
 * its art, drawn at `scale`.
 */
export function chipSlot(x: number, y: number, scale: number): ChipSlot {
  return {
    x: x + SLOT_OFFSET_X * scale,
    bottom: y - SLOT_OFFSET_BOTTOM * scale,
    height: SLOT_HEIGHT * scale,
  };
}

/** Scale that makes a chip texture as tall as the socket. */
export function chipFitScale(
  textureHeight: number,
  chargerScale: number,
): number {
  return (SLOT_HEIGHT * chargerScale) / textureHeight;
}

/** The point closest to (x, y) within `range`, or undefined. */
export function nearestWithin<T extends { x: number; y: number }>(
  x: number,
  y: number,
  points: readonly T[],
  range: number,
): T | undefined {
  let nearest: T | undefined;
  let nearestDist = range;
  for (const point of points) {
    const dist = Math.hypot(point.x - x, point.y - y);
    if (dist < nearestDist) {
      nearest = point;
      nearestDist = dist;
    }
  }
  return nearest;
}

/** Draws the variant of this session. `random` returns a value in [0, 1). */
export function pickVariant(
  variants: FloorVariant[],
  random: () => number = Math.random,
): FloorVariant {
  const index = Math.min(
    Math.floor(random() * variants.length),
    variants.length - 1,
  );
  return variants[index] as FloorVariant;
}
