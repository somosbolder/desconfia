import type * as Phaser from "phaser";

// The badge board of the office. E in front of it opens the panel with every
// badge and its description. No Phaser runtime, so the tests run it as is.

/** Tiled class of the rectangle that makes a board interactive. */
export const BADGE_BOARD_TYPE = "BadgeBoard";

/**
 * How far the player's feet may be from the board's base, in world px, past
 * its left and right edges. The same as the office computer.
 */
export const BADGE_BOARD_RANGE = 130;

/**
 * A `BadgeBoard` rectangle, already scaled to world px. It spans the board,
 * from the top of its frame down to the floor the player stands on.
 */
export interface BadgeBoardSpot {
  name: string;
  left: number;
  right: number;
  /** The middle of the board, where the hint key shows. */
  x: number;
  top: number;
  bottom: number;
}

/** Reads every `BadgeBoard` object from the map's object layers. */
export function parseBadgeBoards(
  objectLayers: Record<
    string,
    { objects: Phaser.Types.Tilemaps.TiledObject[] }
  >,
  scale: number,
): BadgeBoardSpot[] {
  return Object.values(objectLayers).flatMap((layer) =>
    layer.objects.flatMap((obj) => {
      if (obj.type !== BADGE_BOARD_TYPE) return [];
      const x = obj.x ?? 0;
      const y = obj.y ?? 0;
      const width = obj.width ?? 0;
      const height = obj.height ?? 0;
      return [
        {
          name: obj.name,
          left: x * scale,
          right: (x + width) * scale,
          x: (x + width / 2) * scale,
          top: y * scale,
          bottom: (y + height) * scale,
        },
      ];
    }),
  );
}

/**
 * The point of the board's base closest to `playerX`. The player reaches the
 * board from anywhere along it, not only from its middle.
 */
export function boardReachX(spot: BadgeBoardSpot, playerX: number): number {
  return Math.min(Math.max(playerX, spot.left), spot.right);
}

/** The closest board whose base is within range of the player's feet. */
export function findNearbyBadgeBoard(
  spots: readonly BadgeBoardSpot[],
  playerX: number,
  playerFootY: number,
  range: number = BADGE_BOARD_RANGE,
): BadgeBoardSpot | null {
  let nearest: BadgeBoardSpot | null = null;
  let nearestDist = Number.POSITIVE_INFINITY;
  for (const spot of spots) {
    const dist = Math.hypot(
      boardReachX(spot, playerX) - playerX,
      spot.bottom - playerFootY,
    );
    if (dist < range && dist < nearestDist) {
      nearest = spot;
      nearestDist = dist;
    }
  }
  return nearest;
}
