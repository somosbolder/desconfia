import type * as Phaser from "phaser";
import type { TiledProperty } from "../utils/TiledUtils";

/** Tiled object type that draws a standalone image on the map. */
export const MAP_IMAGE_TYPE = "Image";

/**
 * A rectangle in the tilemap, in map px, that shows the image at `path`.
 * The rectangle sets where the image goes and how big it is.
 */
export interface MapImageSpot {
  name: string;
  textureKey: string;
  /** Path under `assets/`, ready for `this.load.image`. */
  path: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  depth?: number;
}

/** Texture key of an image under `assets/` that a Tiled object shows. */
export function mapImageTextureKey(path: string): string {
  return `map_image:${path}`;
}

/**
 * Resolves a Tiled `file` property to a path under `assets/`. Tiled writes
 * the property relative to the map file, so `../../misc/a.png` in
 * `maps/office-mvp/map.json` becomes `misc/a.png`.
 */
export function resolveMapFilePath(mapPath: string, file: string): string {
  const parts = mapPath.split("/").slice(0, -1);
  for (const segment of file.split("/")) {
    if (segment === "..") parts.pop();
    else if (segment !== "." && segment !== "") parts.push(segment);
  }
  return parts.join("/");
}

/**
 * Reads every `Image` object from the map's object layers. An object without
 * an `image` property is skipped with a warning.
 */
export function parseMapImages(
  layers: Iterable<{ objects?: Phaser.Types.Tilemaps.TiledObject[] }>,
  mapPath: string,
): MapImageSpot[] {
  const spots: MapImageSpot[] = [];

  for (const layer of layers) {
    for (const obj of layer.objects ?? []) {
      if (obj.type !== MAP_IMAGE_TYPE) continue;

      const properties = obj.properties as TiledProperty[] | undefined;
      const image = properties?.find((p) => p.name === "image")?.value as
        | string
        | undefined;
      if (!image) {
        console.warn(`[mapImages] "${obj.name}" has no image property`);
        continue;
      }
      const depth = properties?.find((p) => p.name === "depth")?.value as
        | number
        | undefined;

      const path = resolveMapFilePath(mapPath, image);
      spots.push({
        name: obj.name,
        textureKey: mapImageTextureKey(path),
        path,
        x: obj.x ?? 0,
        y: obj.y ?? 0,
        width: obj.width ?? 0,
        height: obj.height ?? 0,
        rotation: obj.rotation ?? 0,
        depth,
      });
    }
  }

  return spots;
}

/** Tiled object type that shows a badge once the player unlocks it. */
export const MAP_BADGE_TYPE = "Badge";

/** A rectangle in the tilemap, in map px, where the badge `badgeId` goes. */
export interface MapBadgeSpot {
  name: string;
  badgeId: string;
  textureKey: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Reads every `Badge` object from the map's object layers. An object without
 * a `badge` property is skipped with a warning.
 */
export function parseMapBadges(
  layers: Iterable<{ objects?: Phaser.Types.Tilemaps.TiledObject[] }>,
): MapBadgeSpot[] {
  const spots: MapBadgeSpot[] = [];

  for (const layer of layers) {
    for (const obj of layer.objects ?? []) {
      if (obj.type !== MAP_BADGE_TYPE) continue;

      const properties = obj.properties as TiledProperty[] | undefined;
      const badgeId = properties?.find((p) => p.name === "badge")?.value as
        | string
        | undefined;
      if (!badgeId) {
        console.warn(`[mapImages] "${obj.name}" has no badge property`);
        continue;
      }

      spots.push({
        name: obj.name,
        badgeId,
        textureKey: `map_badge:${badgeId}`,
        x: obj.x ?? 0,
        y: obj.y ?? 0,
        width: obj.width ?? 0,
        height: obj.height ?? 0,
      });
    }
  }

  return spots;
}
