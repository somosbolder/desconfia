/**
 * Whether the jump animation still holds the player's animation, so walk
 * and idle wait for it. It plays out in the air and ends once she lands,
 * even on a platform she reaches before its last frame.
 *
 * Landing means resting on something: standing on it and not rising off
 * it. `groundVelocityY` is the vertical speed of what she stands on, so a
 * rising moving platform counts too. A frame with no physics step keeps
 * the ground of the jump's frame while she already rises off it, and that
 * frame keeps the jump.
 */
export function jumpHoldsAnim(
  jumpPlaying: boolean,
  standing: boolean,
  velocityY: number,
  groundVelocityY = 0,
): boolean {
  return jumpPlaying && !(standing && velocityY >= groundVelocityY);
}
