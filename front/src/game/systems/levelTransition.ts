import type * as Phaser from "phaser";
import type { TiledProperty } from "../utils/TiledUtils";

/** Tiled object type that sends the player to another level. */
export const LEVEL_TRANSITION_TYPE = "LevelTransition";

/** Distance from the player's feet to the base of the object, in world px. */
export const LEVEL_TRANSITION_RANGE = 130;

/**
 * How far left of a spot's center the player comes back from the level it
 * leads to, in world px. Within LEVEL_TRANSITION_RANGE, so E opens it again
 * right away.
 */
export const RETURN_OFFSET_X = 80;

/**
 * A rectangle in the tilemap, already scaled to world px, that opens the
 * transition to `targetLevelId`. The player interacts from its base.
 */
export interface LevelTransitionSpot {
  name: string;
  targetLevelId: string;
  x: number;
  top: number;
  bottom: number;
}

/**
 * Reads every `LevelTransition` object from the map's object layers. An
 * object without a `targetLevelId` property is skipped with a warning.
 */
export function parseLevelTransitions(
  objectLayers: Record<
    string,
    { objects: Phaser.Types.Tilemaps.TiledObject[] }
  >,
  scale: number,
): LevelTransitionSpot[] {
  const spots: LevelTransitionSpot[] = [];

  for (const layer of Object.values(objectLayers)) {
    for (const obj of layer.objects) {
      if (obj.type !== LEVEL_TRANSITION_TYPE) continue;

      const properties = obj.properties as TiledProperty[] | undefined;
      const targetLevelId = properties?.find((p) => p.name === "targetLevelId")
        ?.value as string | undefined;
      if (!targetLevelId) {
        console.warn(
          `[levelTransition] "${obj.name}" has no targetLevelId property`,
        );
        continue;
      }

      const x = obj.x ?? 0;
      const y = obj.y ?? 0;
      const width = obj.width ?? 0;
      const height = obj.height ?? 0;

      spots.push({
        name: obj.name,
        targetLevelId,
        x: (x + width / 2) * scale,
        top: y * scale,
        bottom: (y + height) * scale,
      });
    }
  }

  return spots;
}

/** The closest spot whose base is within range of the player's feet. */
export function findNearbyLevelTransition(
  spots: readonly LevelTransitionSpot[],
  playerX: number,
  playerFootY: number,
  range: number = LEVEL_TRANSITION_RANGE,
): LevelTransitionSpot | null {
  let nearest: LevelTransitionSpot | null = null;
  let nearestDist = Number.POSITIVE_INFINITY;

  for (const spot of spots) {
    const dist = Math.hypot(spot.x - playerX, spot.bottom - playerFootY);
    if (dist < range && dist < nearestDist) {
      nearest = spot;
      nearestDist = dist;
    }
  }

  return nearest;
}
