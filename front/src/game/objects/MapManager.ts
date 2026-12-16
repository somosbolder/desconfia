import type * as Phaser from "phaser";
import type { MapData } from "../systems/TiledMapLoader";
import type { TiledProperty } from "../utils/TiledUtils";
import { Npc } from "./Npc";
import { Portal } from "./Portal";

export namespace MapManager {
  /**
   * Creates one NPC per `Npc` point of the map. Every such point is Sof-IA,
   * Marli's guide, so the points need no content of their own.
   */
  export function createNpcs(
    scene: Phaser.Scene,
    mapData: MapData,
    scale: number = 6,
  ): Npc[] {
    const npcs: Npc[] = [];

    Object.values(mapData.objectLayers).forEach((layer) => {
      layer.objects.forEach((obj: Phaser.Types.Tilemaps.TiledObject) => {
        const objectType = obj.type;

        if (
          objectType === "Npc" &&
          obj.x !== undefined &&
          obj.y !== undefined
        ) {
          const properties = obj.properties as TiledProperty[] | undefined;
          const flipX =
            (properties?.find((p) => p.name === "flipX")?.value as boolean) ||
            false;

          const npc = new Npc(scene, obj.x * scale, obj.y * scale, {
            speaker: "sofia",
          });
          npc.setFlipX(flipX);
          npcs.push(npc);
        }
      });
    });

    return npcs;
  }

  /**
   * One portal per `Portal` point, paired with the one that shares its
   * `pairID`. Its elevator is centered on the portal and stands on the first
   * tile edge at or below the point, so the point goes in the tile row right
   * above the floor.
   */
  export function createPortals(
    scene: Phaser.Scene,
    mapData: MapData,
    scale: number,
    tileHeight: number,
  ): Portal[] {
    const portals: Portal[] = [];

    Object.values(mapData.objectLayers).forEach((layer) => {
      layer.objects.forEach((obj: Phaser.Types.Tilemaps.TiledObject) => {
        if (
          obj.type === "Portal" &&
          obj.x !== undefined &&
          obj.y !== undefined
        ) {
          const properties = obj.properties as TiledProperty[] | undefined;
          const pairIDProp = properties?.find((p) => p.name === "pairID");
          const pairID = pairIDProp ? pairIDProp.value : undefined;
          const floor = properties?.find((p) => p.name === "floor")?.value;

          if (pairID !== undefined) {
            const width = (obj.width || 16) * scale;
            const height = (obj.height || 16) * scale;

            const cx = obj.x * scale + width / 2;
            const cy = obj.y * scale + height / 2;
            const floorY = Math.ceil(obj.y / tileHeight) * tileHeight * scale;

            const portal = new Portal(
              scene,
              cx,
              cy,
              width,
              height,
              pairID as string | number,
              floorY,
              scale,
            );
            if (typeof floor === "number") portal.floor = floor;
            portals.push(portal);
          }
        }
      });
    });

    portals.forEach((p1) => {
      const pair = portals.find((p2) => p2 !== p1 && p2.pairID === p1.pairID);
      if (pair) {
        p1.targetPortal = pair;
      }
    });

    return portals;
  }
}
