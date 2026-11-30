import type * as Phaser from "phaser";

export interface IObjectFactory {
  create(
    scene: Phaser.Scene,
    objData: Phaser.Types.Tilemaps.TiledObject,
    scale: number,
  ): Phaser.GameObjects.GameObject | null;
}
