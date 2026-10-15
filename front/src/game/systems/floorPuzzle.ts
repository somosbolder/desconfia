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
