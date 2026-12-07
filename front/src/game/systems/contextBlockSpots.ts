import type { ContextBlockData } from "../data/ContextBlockContent";

// Where the map puts each context block. The text lives in the level's
// context_blocks.json; the spot is a Tiled object of class `ContextBlock`
// whose `block` property names the block's id. No Phaser runtime, so the
// tests run it as it is.

export const CONTEXT_BLOCK_TILED_TYPE = "ContextBlock";

/** A context block's spot on the map: the block's bottom center, in world px. */
export interface ContextBlockSpot {
  /** Tiled name, or the id when the object has none. */
  name: string;
  /** The `block` property, or null when the object has none. */
  block: string | null;
  x: number;
  y: number;
}

/** A block with its spot, in world px. */
export interface PlacedContextBlock {
  data: ContextBlockData;
  x: number;
  y: number;
}

interface TiledSpotObject {
  id?: number;
  name?: string;
  type?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  gid?: number;
  properties?: { name: string; value: unknown }[];
}

/**
 * Every object of class `ContextBlock` on the map, in Tiled order. A point
 * stands where it is. A rectangle stands on the middle of its bottom edge,
 * and a tile object, whose y is already its bottom, on the middle of its
 * width.
 */
export function parseContextBlockSpots(
  layers: readonly { objects: readonly TiledSpotObject[] }[],
  scale: number,
): ContextBlockSpot[] {
  return layers.flatMap((layer) =>
    layer.objects.flatMap((obj) => {
      if (obj.type !== CONTEXT_BLOCK_TILED_TYPE) return [];
      if (obj.x === undefined || obj.y === undefined) return [];
      const width = obj.width ?? 0;
      const height = obj.gid === undefined ? (obj.height ?? 0) : 0;
      const block = obj.properties?.find((p) => p.name === "block")?.value;
      return [
        {
          name: obj.name || String(obj.id ?? 0),
          block: typeof block === "string" && block !== "" ? block : null,
          x: (obj.x + width / 2) * scale,
          y: (obj.y + height) * scale,
        },
      ];
    }),
  );
}

/**
 * Pairs each block with the spot that names it, in the content's order.
 * `unplaced` lists the ids of blocks no spot names, and `strays` the names
 * of spots that place nothing: no `block`, an id the content lacks, or a
 * block an earlier spot already placed.
 */
export function placeContextBlocks(
  blocks: readonly ContextBlockData[],
  spots: readonly ContextBlockSpot[],
): {
  placed: PlacedContextBlock[];
  unplaced: string[];
  strays: string[];
} {
  const ids = new Set(blocks.map((block) => block.id));
  const spotOf = new Map<string, ContextBlockSpot>();
  const strays: string[] = [];
  for (const spot of spots) {
    if (spot.block === null || !ids.has(spot.block) || spotOf.has(spot.block)) {
      strays.push(spot.name);
      continue;
    }
    spotOf.set(spot.block, spot);
  }

  const placed: PlacedContextBlock[] = [];
  const unplaced: string[] = [];
  for (const data of blocks) {
    const spot = spotOf.get(data.id);
    if (spot) placed.push({ data, x: spot.x, y: spot.y });
    else unplaced.push(data.id);
  }
  return { placed, unplaced, strays };
}
