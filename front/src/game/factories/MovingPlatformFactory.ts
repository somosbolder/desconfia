import type * as Phaser from "phaser";
import { MovingPlatform } from "../objects/MovingPlatform";
import {
  readPlatformImage,
  readPlatformOneWay,
  readPlatformPath,
} from "../systems/movingPlatform";
import { TiledUtils } from "../utils/TiledUtils";
import type { IObjectFactory } from "./IObjectFactory";

/**
 * Builds a `MovingPlatform` from a Tiled object at its start point, and its
 * properties set the path and whether it is one-way. With an `image`, the object's top left corner
 * places the image and the image sets the size. Without one, the object is
 * a rectangle that sets both.
 */
export class MovingPlatformFactory implements IObjectFactory {
  /** `mapPath` is the map JSON's path, which `image` is relative to. */
  constructor(private readonly mapPath: string) {}

  create(
    scene: Phaser.Scene,
    objData: Phaser.Types.Tilemaps.TiledObject,
    scale: number,
  ): MovingPlatform | null {
    const { x, y, width, height } = TiledUtils.scaleCoords(objData, scale);
    const path = readPlatformPath(objData);
    const oneWay = readPlatformOneWay(objData);

    const image = readPlatformImage(objData, this.mapPath);
    if (image && scene.textures.exists(image.textureKey)) {
      return new MovingPlatform(scene, x, y, image, path, scale, oneWay);
    }
    if (image) {
      console.warn(
        `[MovingPlatform] "${objData.name}" image did not load: ${image.path}`,
      );
    }

    if (width <= 0 || height <= 0) {
      console.warn(
        `[MovingPlatform] "${objData.name}" has no image and no rectangle size`,
      );
      return null;
    }
    return new MovingPlatform(
      scene,
      x,
      y,
      { width, height },
      path,
      scale,
      oneWay,
    );
  }
}
