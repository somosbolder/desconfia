import type { FloorContent, FloorVariant } from "../data/FloorContent";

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

export type LabelKind = "floor" | "repair";

/**
 * Kind of a label from its Tiled `clues` property. "repair" holds the clues
 * of the terminal's repair; anything else holds the floor puzzle's clues.
 */
export function labelKind(clues: unknown): LabelKind {
  return clues === "repair" ? "repair" : "floor";
}

/**
 * Lines a label says. Each label switches from its clues to its solved lines
 * once its step is done: the switch for the floor label, the repair for the
 * repair label. Without solved lines it keeps the clues.
 */
export function labelLines(
  kind: LabelKind,
  progress: { solved: boolean; repaired: boolean },
  content: FloorContent,
  variant: FloorVariant,
): string[] | undefined {
  if (kind === "repair") {
    return (
      (progress.repaired ? content.repairSolvedClues : undefined) ??
      content.repairClues
    );
  }
  return (progress.solved ? variant.solvedClues : undefined) ?? variant.clues;
}
