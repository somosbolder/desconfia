// The badge slots of the office board. Every slot shows: a locked badge shows
// a silhouette of its art, and the unlocked badge's icon covers it. No Phaser
// runtime, so the tests run it as is.

/** Tint of a locked badge's silhouette, a gray. */
export const BADGE_SILHOUETTE_COLOR = 0xb0b7c3;

/**
 * Whether the board draws the badge's full icon. Otherwise the slot keeps its
 * silhouette. `showAll` is the debug switch that unlocks every badge.
 */
export function isBadgeShown(
  badgeId: string,
  unlockedIds: readonly string[],
  showAll: boolean = false,
): boolean {
  return showAll || unlockedIds.includes(badgeId);
}
