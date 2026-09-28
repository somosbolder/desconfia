import type * as Phaser from "phaser";
import type { InteractiveItem } from "../objects/interactives/InteractiveItem";

export interface IObjectFactory {
  create(
    scene: Phaser.Scene,
    objData: Phaser.Types.Tilemaps.TiledObject,
    scale: number,
  ): InteractiveItem | null;
}
