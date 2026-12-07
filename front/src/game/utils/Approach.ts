/** Where the player stops when she walks up to someone, in world px. */
export interface ApproachSpot {
  x: number;
  /** She faces left there, toward someone on her left. */
  faceLeft: boolean;
}

/** Closer than this to the spot, in world px, she has arrived. */
const ARRIVAL_TOLERANCE = 1;

/**
 * The spot `distance` from the target, on the side the player is on, facing
 * the target. A player standing on the target's x takes its right side.
 */
export function approachSpot(
  playerX: number,
  targetX: number,
  distance: number,
): ApproachSpot {
  const onLeft = playerX < targetX;
  return {
    x: onLeft ? targetX - distance : targetX + distance,
    faceLeft: !onLeft,
  };
}

/**
 * Speed for the next physics step of a walk with `remaining` px left to the
 * spot: `speed`, or just enough to stop on the spot. Zero once she is there
 * or past it.
 */
export function approachSpeed(
  remaining: number,
  speed: number,
  stepsPerSecond: number,
): number {
  if (remaining < ARRIVAL_TOLERANCE) return 0;
  return Math.min(speed, remaining * stepsPerSecond);
}
