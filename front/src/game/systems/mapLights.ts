import type * as Phaser from "phaser";
import { canUseLighting, parseColor } from "../utils/lightUtils";
import type { TiledProperty } from "../utils/TiledUtils";

// Lights placed in Tiled. Each one is a point, a rectangle or a tile object,
// and shines from its center. Every property is optional. A light with a
// `floor` only shines while the player is on that floor, so a map with many
// floors keeps few lights on at once. A light with `blackout` set to true
// stays off until the scene's light goes out, like the office computer
// after the blackout news.

/** Tiled object type of a round light that shines all around. */
export const LIGHT_TYPE = "Light";

/**
 * Tiled object type of an emergency siren light. The lamp itself is a tile
 * of the map, and the object sits on top of it.
 */
export const SIREN_TYPE = "Siren";

/** Values a `Light` takes when its object leaves the property out. */
export const LIGHT_DEFAULTS = {
  color: 0xffffff,
  /** How far the light reaches, in map px. */
  radius: 48,
  intensity: 1,
};

/** Values a `Siren` takes when its object leaves the property out. */
export const SIREN_DEFAULTS = {
  color: 0xff2a1a,
  /** How far the beams reach, in map px. */
  radius: 72,
  intensity: 2.5,
  /** Full turns per second. A negative value turns the other way. */
  turnsPerSecond: 0.5,
  /** Width of each beam where it is fully lit, in degrees. */
  beamAngle: 18,
  /** Soft edge that fades out around each beam, in degrees. */
  beamFade: 18,
};

// Height of a light over the map, as a share of its radius. Phaser lights a
// flat surface by the angle the light hits it, so a low light leaves the
// walls around it dark. Higher than Phaser's default of 0.1 for that.
const LIGHT_HEIGHT_RATIO = 0.4;

// The two siren beams point opposite ways, like a rotating beacon. Each one
// covers at most half a turn, the most two beams take without overlapping.
const BEAM_OFFSETS = [0, Math.PI];
const MAX_BEAM_DEGREES = 180;
const FULL_TURN = Math.PI * 2;
const MS_PER_SECOND = 1000;

/** A light from the tilemap, already scaled to world px. */
export interface LightSpot {
  name: string;
  x: number;
  y: number;
  color: number;
  radius: number;
  intensity: number;
  /** Floor the light belongs to. Without it, the light is always on. */
  floor?: number;
  /** Only shines once the scene's light goes out, see `setBlackout`. */
  blackout?: boolean;
}

/** A siren from the tilemap, already scaled to world px. */
export interface SirenSpot extends LightSpot {
  turnsPerSecond: number;
  /** Fully lit width of each beam, in radians. */
  innerAngle: number;
  /** Width of each beam with its soft edge, in radians. */
  outerAngle: number;
}

export interface MapLights {
  lights: LightSpot[];
  sirens: SirenSpot[];
}

/** A beam width in degrees, kept within half a turn, in radians. */
function beamRadians(degrees: number): number {
  const clamped = Math.min(Math.max(degrees, 0), MAX_BEAM_DEGREES);
  return (clamped * Math.PI) / MAX_BEAM_DEGREES;
}

function numberProperty(
  properties: TiledProperty[] | undefined,
  name: string,
): number | undefined {
  const value = properties?.find((p) => p.name === name)?.value;
  return typeof value === "number" && Number.isFinite(value)
    ? value
    : undefined;
}

/**
 * Center, `color`, `radius` in map px, `intensity`, `floor` and `blackout`
 * of a light object.
 */
function readLight(
  obj: Phaser.Types.Tilemaps.TiledObject,
  scale: number,
  defaults: typeof LIGHT_DEFAULTS,
): LightSpot {
  const properties = obj.properties as TiledProperty[] | undefined;
  const rawColor = properties?.find((p) => p.name === "color")?.value;
  const width = obj.width ?? 0;
  const height = obj.height ?? 0;
  // A tile object hangs from its bottom left corner, a rectangle from its
  // top left one.
  const top = (obj.y ?? 0) - (obj.gid ? height : 0);

  return {
    name: obj.name,
    x: ((obj.x ?? 0) + width / 2) * scale,
    y: (top + height / 2) * scale,
    color: rawColor === undefined ? defaults.color : parseColor(rawColor),
    radius: (numberProperty(properties, "radius") ?? defaults.radius) * scale,
    intensity: numberProperty(properties, "intensity") ?? defaults.intensity,
    floor: numberProperty(properties, "floor"),
    ...(properties?.find((p) => p.name === "blackout")?.value === true && {
      blackout: true,
    }),
  };
}

/**
 * Reads every `Light` and `Siren` object from the map's object layers. A
 * siren also takes `turnsPerSecond`, and `beamAngle` and `beamFade` in
 * degrees.
 */
export function parseMapLights(
  objectLayers: Record<
    string,
    { objects: Phaser.Types.Tilemaps.TiledObject[] }
  >,
  scale: number,
): MapLights {
  const result: MapLights = { lights: [], sirens: [] };

  for (const layer of Object.values(objectLayers)) {
    for (const obj of layer.objects) {
      if (obj.type === LIGHT_TYPE) {
        result.lights.push(readLight(obj, scale, LIGHT_DEFAULTS));
      } else if (obj.type === SIREN_TYPE) {
        const properties = obj.properties as TiledProperty[] | undefined;
        const beamAngle =
          numberProperty(properties, "beamAngle") ?? SIREN_DEFAULTS.beamAngle;
        const beamFade =
          numberProperty(properties, "beamFade") ?? SIREN_DEFAULTS.beamFade;
        result.sirens.push({
          ...readLight(obj, scale, SIREN_DEFAULTS),
          turnsPerSecond:
            numberProperty(properties, "turnsPerSecond") ??
            SIREN_DEFAULTS.turnsPerSecond,
          innerAngle: beamRadians(beamAngle),
          outerAngle: beamRadians(beamAngle + Math.max(0, beamFade)),
        });
      }
    }
  }

  return result;
}

/** The Phaser lights of one Tiled object, and the tween that turns them. */
interface PlacedLight {
  floor: number | undefined;
  lights: Phaser.GameObjects.Light[];
  turn?: Phaser.Tweens.Tween;
  /** The intensity of a `blackout` light once the light is fully out. */
  blackoutIntensity?: number;
}

/** Two opposite beams that keep turning in the plane of the map. */
function createSiren(scene: Phaser.Scene, spot: SirenSpot): PlacedLight {
  const beams = BEAM_OFFSETS.map((offset) =>
    scene.lights.addConeLight(
      spot.x,
      spot.y,
      spot.radius,
      spot.color,
      spot.intensity,
      offset,
      spot.innerAngle,
      spot.outerAngle,
      spot.radius * LIGHT_HEIGHT_RATIO,
    ),
  );
  if (spot.turnsPerSecond === 0) return { floor: spot.floor, lights: beams };

  const direction = Math.sign(spot.turnsPerSecond);
  const turn = scene.tweens.addCounter({
    from: 0,
    to: FULL_TURN,
    duration: MS_PER_SECOND / Math.abs(spot.turnsPerSecond),
    repeat: -1,
    onUpdate: (tween) => {
      const angle = direction * (tween.getValue() ?? 0);
      beams.forEach((beam, index) => {
        beam.coneRotation = angle + BEAM_OFFSETS[index];
      });
    },
  });
  return { floor: spot.floor, lights: beams, turn };
}

/**
 * The map's lights in the scene. They all start on, except the `blackout`
 * ones, which wait for `setBlackout`. Lights are WebGL only,
 * so Canvas gets none. Phaser drops the lights and the tweens when the
 * scene shuts down.
 */
export class MapLightSet {
  private placed: PlacedLight[] = [];

  constructor(scene: Phaser.Scene, mapLights: MapLights) {
    if (!canUseLighting(scene)) return;

    for (const spot of mapLights.lights) {
      const light = scene.lights.addLight(
        spot.x,
        spot.y,
        spot.radius,
        spot.color,
        spot.blackout ? 0 : spot.intensity,
        spot.radius * LIGHT_HEIGHT_RATIO,
      );
      this.placed.push({
        floor: spot.floor,
        lights: [light],
        ...(spot.blackout && { blackoutIntensity: spot.intensity }),
      });
    }
    for (const spot of mapLights.sirens) {
      this.placed.push(createSiren(scene, spot));
    }
  }

  /**
   * How far the scene's light went out, from 0, lit, to 1, out. The
   * `blackout` lights shine that share of their intensity, so they fade in
   * as the scene darkens.
   */
  setBlackout(amount: number) {
    const share = Math.min(Math.max(amount, 0), 1);
    for (const { lights, blackoutIntensity } of this.placed) {
      if (blackoutIntensity === undefined) continue;
      for (const light of lights) light.intensity = blackoutIntensity * share;
    }
  }

  /**
   * Keeps on only the lights of the given floors, and the ones without a
   * floor. The sirens of the other floors also stop turning.
   */
  showFloors(floors: number[]) {
    for (const { floor, lights, turn } of this.placed) {
      const on = floor === undefined || floors.includes(floor);
      for (const light of lights) light.setVisible(on);
      if (on) turn?.resume();
      else turn?.pause();
    }
  }
}

/** Perceived brightness of an RGB integer, from 0 to 255. */
export function luma(color: number): number {
  const r = (color >> 16) & 0xff;
  const g = (color >> 8) & 0xff;
  const b = color & 0xff;
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
