/**
 * The backpack's three spots, as a triangle with its tip up: 0 on top,
 * 1 bottom left and 2 bottom right. A floor has three blocks and they
 * vanish when its elevator opens, so Marli never carries more.
 */
export const SLOT_COUNT = 3;

/** The triangle's drawing area and each spot's square, in CSS px. */
export const STAGE = { width: 820, height: 560 } as const;
export const SLOT_PX = 128;
/** Height of the folder tab above a filled spot. */
export const TAB_PX = 10;

const HALF = SLOT_PX / 2;

/** Center of each spot inside the stage. */
export const SLOT_CENTERS = [
  { x: STAGE.width / 2, y: TAB_PX + HALF },
  { x: HALF, y: STAGE.height - HALF },
  { x: STAGE.width - HALF, y: STAGE.height - HALF },
] as const;

/** The bin in the middle of the triangle, where a block let go drops. */
export const TRASH = {
  x: SLOT_CENTERS.reduce((sum, c) => sum + c.x, 0) / SLOT_CENTERS.length,
  y: SLOT_CENTERS.reduce((sum, c) => sum + c.y, 0) / SLOT_CENTERS.length,
  radius: 72,
} as const;

/** A block id per spot, or null where the spot is free. */
export type Slots = (string | null)[];

export const EMPTY_SLOTS: Slots = Array(SLOT_COUNT).fill(null);

/**
 * Puts the carried blocks in the spots. A block keeps the spot it had, so a
 * drop leaves a gap instead of shifting the others, and a new block takes
 * the first free spot.
 */
export function assignSlots(previous: Slots, ids: readonly string[]): Slots {
  const slots = previous.map((id) => (id && ids.includes(id) ? id : null));
  for (const id of ids) {
    if (slots.includes(id)) continue;
    const free = slots.indexOf(null);
    if (free === -1) break;
    slots[free] = id;
  }
  return slots;
}

// The spot each key leads to, from spots 0, 1 and 2.
const MOVES: Record<string, readonly [number, number, number]> = {
  w: [0, 0, 0],
  arrowup: [0, 0, 0],
  s: [1, 1, 2],
  arrowdown: [1, 1, 2],
  a: [1, 1, 1],
  arrowleft: [1, 1, 1],
  d: [2, 2, 2],
  arrowright: [2, 2, 2],
};

/** The spot a key moves to from `slot`, or null when it is not a move key. */
export function nextSlot(slot: number, key: string): number | null {
  return MOVES[key.toLowerCase()]?.[slot] ?? null;
}

/**
 * Whether a block let go at this point of the stage drops at Marli's feet:
 * on the bin, or off the triangle. Anywhere else on it, the block goes
 * back to its spot.
 */
export function dropsAt(x: number, y: number): boolean {
  return isOnTrash(x, y) || !isOnTriangle(x, y);
}

export function isOnTrash(x: number, y: number): boolean {
  return Math.hypot(x - TRASH.x, y - TRASH.y) <= TRASH.radius;
}

/**
 * Whether a point of the stage lies on the triangle: inside the one the
 * spots make, or on a spot with its tab.
 */
function isOnTriangle(x: number, y: number): boolean {
  const onSlot = SLOT_CENTERS.some(
    (c) =>
      Math.abs(x - c.x) <= HALF && y >= c.y - HALF - TAB_PX && y <= c.y + HALF,
  );
  if (onSlot) return true;

  // The point is inside when it sits on the same side of all three edges.
  const sides = SLOT_CENTERS.map((a, i) => {
    const b = SLOT_CENTERS[(i + 1) % SLOT_COUNT];
    return Math.sign((b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x));
  });
  return sides.every((s) => s >= 0) || sides.every((s) => s <= 0);
}
