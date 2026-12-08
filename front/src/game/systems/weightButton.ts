// ============================================================
//  WEIGHT BUTTON
//  The rules of the `WeightButton` object: its Tiled settings, how
//  far the weight Marli carries presses it, how tall its plate stands
//  and when she stands on it.
// ============================================================

import type * as Phaser from "phaser";
import { WEIGHT_BUTTON } from "../objects/WeightButtonConfig";
import { TiledUtils } from "../utils/TiledUtils";

/** How a button behaves, as set in Tiled. */
export interface WeightButtonSettings {
  /** Weight that presses it fully and opens its door. */
  requiredWeight: number;
  /** The Tiled id of the `Door` it opens, or null. */
  doorId: number | null;
}

/**
 * The settings of a `WeightButton` object. A `requiredWeight` left out, or
 * not a positive whole number, takes the default from `WEIGHT_BUTTON`.
 * Tiled writes 0 for an object property left empty.
 */
export function readWeightButtonSettings(
  obj: Phaser.Types.Tilemaps.TiledObject,
): WeightButtonSettings {
  const rawWeight = TiledUtils.getProperty(obj, "requiredWeight");
  const weight = Number(rawWeight);
  const validWeight = Number.isInteger(weight) && weight > 0;
  if (rawWeight !== undefined && !validWeight) {
    console.warn(
      `[WeightButton] "${obj.name}" has an invalid requiredWeight: ${String(rawWeight)}`,
    );
  }

  const doorId = Number(TiledUtils.getProperty(obj, "door"));
  return {
    requiredWeight: validWeight
      ? weight
      : WEIGHT_BUTTON.DEFAULTS.requiredWeight,
    doorId: Number.isInteger(doorId) && doorId > 0 ? doorId : null,
  };
}

/**
 * How far a button is pressed, from 0 up to `requiredWeight`. Standing on
 * it, Marli presses it by the weight she carries. A button that opened its
 * door stays fully down.
 */
export function buttonPress(
  standing: boolean,
  weight: number,
  requiredWeight: number,
  latched: boolean,
): number {
  if (latched) return requiredWeight;
  if (!standing) return 0;
  return Math.min(Math.max(weight, 0), requiredWeight);
}

/**
 * How tall a button's plate stands on its base, in map px, pressed `press`
 * out of `requiredWeight`. It sinks `PRESS_DEPTH` when fully pressed.
 */
export function plateHeight(press: number, requiredWeight: number): number {
  const { PLATE_HEIGHT, PRESS_DEPTH } = WEIGHT_BUTTON.LOOK;
  return PLATE_HEIGHT - (PRESS_DEPTH * press) / requiredWeight;
}

/**
 * Whether feet that span `left` to `right` and rest at `bottom` stand on a
 * plate that spans `plate.left` to `plate.right` with its top at
 * `plate.topY`, within `tolerance`. All in the same units. Feet on the
 * floor beside or under the plate's top do not stand on it.
 */
export function standsOnButton(
  feet: { left: number; right: number; bottom: number },
  plate: { left: number; right: number; topY: number },
  tolerance: number,
): boolean {
  return (
    feet.right > plate.left &&
    feet.left < plate.right &&
    Math.abs(feet.bottom - plate.topY) <= tolerance
  );
}
