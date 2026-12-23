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

/** The level after `levelId` in the story, if any. */
export type NextLevelOf = (levelId: string) => string | undefined;

/**
 * The levels a spot leads to, in order: its `targetLevelId`, then each next
 * level. A loop in the chain ends it.
 */
export function levelChain(start: string, nextOf: NextLevelOf): string[] {
  const chain = [start];
  for (let next = nextOf(start); next && !chain.includes(next); ) {
    chain.push(next);
    next = nextOf(next);
  }
  return chain;
}

/**
 * The level a spot opens now: the first level of its chain that is not
 * completed, or the last one when all of them are.
 */
export function resolveLevelTarget(
  start: string,
  nextOf: NextLevelOf,
  isCompleted: (levelId: string) => boolean,
): string {
  const chain = levelChain(start, nextOf);
  return (
    chain.find((levelId) => !isCompleted(levelId)) ?? chain.at(-1) ?? start
  );
}

/**
 * Whether the computer offers the level choice: every level of its chain is
 * completed. Before that it opens the next level, as it always did.
 */
export function choiceUnlocked(
  chain: readonly string[],
  isCompleted: (levelId: string) => boolean,
): boolean {
  return chain.length > 0 && chain.every((levelId) => isCompleted(levelId));
}

/** The cursor row after `delta` steps, held between the first and last row. */
export function moveChoice(
  index: number,
  delta: number,
  count: number,
): number {
  if (count <= 0) return 0;
  return Math.min(count - 1, Math.max(0, index + delta));
}

/** The cursor starts on the last row, the level the computer opened before. */
export function initialChoiceIndex(count: number): number {
  return Math.max(0, count - 1);
}

/** Whether a spot leads to `levelId`, now or once earlier levels are done. */
export function leadsTo(
  spot: LevelTransitionSpot,
  levelId: string,
  nextOf: NextLevelOf,
): boolean {
  return levelChain(spot.targetLevelId, nextOf).includes(levelId);
}

/**
 * The level whose next level is `levelId`, among `levelIds`. Undefined for
 * the first level of the story.
 */
export function previousLevelOf(
  levelId: string,
  levelIds: readonly string[],
  nextOf: NextLevelOf,
): string | undefined {
  return levelIds.find((id) => id !== levelId && nextOf(id) === levelId);
}
