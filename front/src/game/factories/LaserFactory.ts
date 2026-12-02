import type * as Phaser from "phaser";
import { Laser } from "../objects/Laser";
import { readLaserSettings, respawnPointId } from "../systems/laser";
import { TiledUtils } from "../utils/TiledUtils";
import type { IObjectFactory } from "./IObjectFactory";

/** Builds a `Laser` from a Tiled point, the emitter of its beam. */
export class LaserFactory implements IObjectFactory {
  create(
    scene: Phaser.Scene,
    objData: Phaser.Types.Tilemaps.TiledObject,
    scale: number,
  ): Laser {
    const { x, y } = TiledUtils.scaleCoords(objData, scale);
    return new Laser(
      scene,
      x,
      y,
      objData.name || String(objData.id),
      readLaserSettings(objData),
      respawnPointId(objData),
      scale,
    );
  }
}
