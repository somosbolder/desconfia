/**
 * Whether the jump animation still holds the player's animation, so walk
 * and idle wait for it. It plays out in the air and ends once she lands,
 * even on a platform she reaches before its last frame.
 *
 * Landing means resting on something: blocked below and not rising. A
 * frame with no physics step keeps the ground flag of the jump's frame
 * while she already rises, and that frame keeps the jump.
 */
export function jumpHoldsAnim(
  jumpPlaying: boolean,
  blockedDown: boolean,
  velocityY: number,
): boolean {
  return jumpPlaying && !(blockedDown && velocityY >= 0);
}
