import type * as Phaser from "phaser";
import { LayoutConfig } from "../constants/LayoutConfig";

/**
 * Resolves the vertical follow offset the camera can actually afford right
 * now, given its current zoom and the size of the followed sprite.
 *
 * Phaser subtracts `followOffset` from the follow target to get the camera's
 * focal point, and only *then* clamps the scroll against the camera bounds.
 * Two consequences bite us:
 *
 * - the offset is in world pixels, so the same value frames the player
 *   differently at every zoom level (and the dialogue zoom tween changes the
 *   zoom mid-game);
 * - the offset is spent out of the half-view that sits *below* the focal
 *   point (`camera.height / zoom / 2`). Once it eats more than that half-view
 *   has to spare, the ground the player stands on drops below the bottom edge
 *   of the view — and down at the map's bottom limit the camera has no room
 *   left to scroll further down and compensate, so the tile simply never
 *   shows up until the zoom is lowered (which widens the half-view again).
 *
 * So FOLLOW_OFFSET_Y is read as *screen* pixels — the framing then stays the
 * same at any zoom — and capped to whatever still keeps the player's feet plus
 * FOLLOW_BOTTOM_MARGIN of ground inside the view.
 */
export function resolveFollowOffsetY(
  camera: Phaser.Cameras.Scene2D.Camera,
  target: { displayHeight: number },
): number {
  const halfView = camera.height / camera.zoom / 2;
  const footRoom =
    target.displayHeight / 2 + LayoutConfig.GAME.CAMERA.FOLLOW_BOTTOM_MARGIN;
  const desired = LayoutConfig.GAME.CAMERA.FOLLOW_OFFSET_Y / camera.zoom;

  // Only the positive side needs capping: a negative offset pushes the camera
  // *below* the player, which never hides the ground under their feet.
  return Math.min(desired, Math.max(0, halfView - footRoom));
}
