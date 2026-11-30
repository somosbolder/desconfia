import type * as Phaser from "phaser";
import { LayoutConfig } from "../constants/LayoutConfig";
import type { IObjectFactory } from "../factories/IObjectFactory";
import type { MapData } from "./TiledMapLoader";

/**
 * The lowercase type that picks a Tiled object's factory: its class, or the
 * name of its layer without a final "s".
 */
export function tiledObjectType(
  obj: Phaser.Types.Tilemaps.TiledObject,
  layerName: string,
): string {
  const type = String(
    obj.type || (obj as Record<string, unknown>).class || "",
  ).toLowerCase();
  if (type) return type;
  const fromLayer = layerName.toLowerCase();
  return fromLayer.endsWith("s") ? fromLayer.slice(0, -1) : fromLayer;
}

/**
 * Turns Tiled objects into game objects. Each object type maps to a
 * factory registered with `registerFactory`. Objects without a registered
 * factory are ignored.
 */
export class ObjectLayerProcessor {
  private factories: Map<string, IObjectFactory> = new Map();

  public registerFactory(type: string, factory: IObjectFactory) {
    this.factories.set(type.toLowerCase(), factory);
  }

  public process(
    scene: Phaser.Scene,
    mapData: MapData,
    scale: number = LayoutConfig.GAME.MAP_SCALE,
  ): Phaser.GameObjects.GameObject[] {
    const items: Phaser.GameObjects.GameObject[] = [];

    for (const [layerName, layer] of Object.entries(mapData.objectLayers)) {
      layer.objects.forEach((obj: Phaser.Types.Tilemaps.TiledObject) => {
        const factory = this.factories.get(tiledObjectType(obj, layerName));
        if (!factory) return;

        const item = factory.create(scene, obj, scale);
        if (item) {
          items.push(item);
        }
      });
    }

    return items;
  }
}
