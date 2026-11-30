import * as Phaser from "phaser";
import type { InteractiveType } from "../../types/InteractiveTypes";

export interface InteractiveConfig {
  x: number;
  y: number;
  texture: string;
  frame?: string | number;
  id?: string;
  name?: string;
  type: InteractiveType;
}

export abstract class InteractiveItem extends Phaser.Physics.Arcade.Sprite {
  public itemId: string;
  public itemName: string;
  public interactiveType: InteractiveType;
  /** Where the item was created, in world px. A laser hit sends it back. */
  public readonly homeX: number;
  public readonly homeY: number;

  constructor(scene: Phaser.Scene, config: InteractiveConfig) {
    super(scene, config.x, config.y, config.texture, config.frame);
    this.homeX = config.x;
    this.homeY = config.y;

    this.itemId = config.id || Phaser.Math.RND.uuid();
    this.itemName = config.name || "Interactive";
    this.interactiveType = config.type;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    const body = this.body as Phaser.Physics.Arcade.Body;
    if (body) {
      body.setAllowGravity(true);
      body.setGravity(0, 4000);
    }

    this.setInteractive({ useHandCursor: false });

    this.on("pointerdown", this.onPointerDown, this);
  }

  /** Puts the item back where it was created, at rest. */
  public returnHome() {
    const body = this.body as Phaser.Physics.Arcade.Body | null;
    if (body) {
      body.reset(this.homeX, this.homeY);
    } else {
      this.setPosition(this.homeX, this.homeY);
    }
  }

  protected abstract onPointerDown(pointer: Phaser.Input.Pointer): void;
}
