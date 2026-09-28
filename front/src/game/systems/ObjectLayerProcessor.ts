import type * as Phaser from "phaser";
import { LayoutConfig } from "../constants/LayoutConfig";
import type { IObjectFactory } from "../factories/IObjectFactory";
import type { InteractiveItem } from "../objects/interactives/InteractiveItem";
import type { MapData } from "./TiledMapLoader";

/**
 * Turns Tiled objects into interactive items. Each object type maps to a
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
  ): InteractiveItem[] {
    const items: InteractiveItem[] = [];

    for (const [layerName, layer] of Object.entries(mapData.objectLayers)) {
      layer.objects.forEach((obj: Phaser.Types.Tilemaps.TiledObject) => {
        let type = String(
          obj.type || (obj as Record<string, unknown>).class || "",
        ).toLowerCase();

        if (!type) {
          type = layerName.toLowerCase();
          if (type.endsWith("s")) type = type.slice(0, -1);
        }

        const factory = this.factories.get(type);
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
