import * as Phaser from "phaser";
import { clearOpenDoorway } from "../utils/ElevatorDoors";
import { ELEVATOR } from "./ElevatorConfig";

const { SHEET, FRAMES } = ELEVATOR;

/**
 * Builds the doors texture: the elevator sheet with each frame's open gap
 * cleared. Over the cabin, it shows every frame of the sheet as drawn.
 */
function createDoorsTexture(scene: Phaser.Scene) {
  const source = scene.textures.get(SHEET.key).getSourceImage();
  if (
    !(source instanceof HTMLImageElement) &&
    !(source instanceof HTMLCanvasElement)
  ) {
    return;
  }
  const { width, height } = source;
  const canvas = scene.textures.createCanvas(ELEVATOR.DOORS_KEY, width, height);
  if (!canvas) return;

  canvas.draw(0, 0, source, false);
  const pixels = canvas.getData(0, 0, width, height);
  clearOpenDoorway(pixels.data, {
    width,
    height,
    frameWidth: SHEET.frameWidth,
    closedFrame: FRAMES.ON,
    openFrame: FRAMES.OPEN,
  });
  canvas.putData(pixels, 0, 0);
  canvas.refresh();

  scene.textures.addSpriteSheet(ELEVATOR.DOORS_KEY, canvas, {
    frameWidth: SHEET.frameWidth,
    frameHeight: SHEET.frameHeight,
  });
}

/**
 * The elevator a portal stands in. The open cabin is drawn behind Marli and
 * the doors in front of her, so she can ride between them. Together they show
 * each frame of the elevator sheet.
 */
export class Elevator {
  readonly x: number;
  /** World y of the floor the elevator stands on. */
  readonly floorY: number;
  private readonly cabin: Phaser.GameObjects.Image;
  private readonly doors: Phaser.GameObjects.Sprite;
  private lit = true;
  private shut = true;

  static preload(scene: Phaser.Scene) {
    scene.load.spritesheet(SHEET.key, SHEET.path, {
      frameWidth: SHEET.frameWidth,
      frameHeight: SHEET.frameHeight,
    });
  }

  /**
   * Cuts the doors out of the loaded sheet, once per game, and creates their
   * animation. Without the sheet, the doors have no animation and a ride
   * skips their moves.
   */
  static createAnims(scene: Phaser.Scene) {
    if (!scene.textures.exists(SHEET.key)) return;
    if (!scene.textures.exists(ELEVATOR.DOORS_KEY)) {
      createDoorsTexture(scene);
    }
    if (
      !scene.textures.exists(ELEVATOR.DOORS_KEY) ||
      scene.anims.exists(ELEVATOR.OPEN_ANIM)
    ) {
      return;
    }
    scene.anims.create({
      key: ELEVATOR.OPEN_ANIM,
      frames: scene.anims.generateFrameNumbers(ELEVATOR.DOORS_KEY, {
        start: FRAMES.ON,
        end: FRAMES.OPEN,
      }),
      frameRate: ELEVATOR.DOOR_FRAME_RATE,
      repeat: 0,
    });
  }

  constructor(scene: Phaser.Scene, x: number, floorY: number, scale: number) {
    this.x = x;
    this.floorY = floorY;
    this.cabin = scene.add
      .image(x, floorY, SHEET.key, FRAMES.OPEN)
      .setOrigin(0.5, 1)
      .setScale(scale)
      .setDepth(ELEVATOR.DEPTH.CABIN);
    this.doors = scene.add
      .sprite(x, floorY, ELEVATOR.DOORS_KEY, FRAMES.ON)
      .setOrigin(0.5, 1)
      .setScale(scale)
      .setDepth(ELEVATOR.DEPTH.DOORS);
  }

  /** World y of the elevator's top, where a sign over it can stand. */
  get top(): number {
    return this.floorY - this.doors.displayHeight;
  }

  /** Green while the elevator can take Marli, red otherwise. */
  setLit(lit: boolean) {
    if (lit === this.lit) return;
    this.lit = lit;
    if (this.shut) this.showLight();
  }

  /** Resolves once the doors are fully open. */
  open(): Promise<void> {
    this.shut = false;
    return this.playDoors(false);
  }

  /** Resolves once the doors are shut, with the light back on. */
  async close(): Promise<void> {
    await this.playDoors(true);
    this.shut = true;
    this.showLight();
  }

  destroy() {
    this.cabin.destroy();
    this.doors.destroy();
  }

  private showLight() {
    this.doors.setFrame(this.lit ? FRAMES.ON : FRAMES.OFF);
  }

  private playDoors(reverse: boolean): Promise<void> {
    const doors = this.doors;
    if (!doors.scene.anims.exists(ELEVATOR.OPEN_ANIM)) {
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      doors.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => resolve());
      if (reverse) {
        doors.playReverse(ELEVATOR.OPEN_ANIM);
      } else {
        doors.play(ELEVATOR.OPEN_ANIM);
      }
    });
  }
}
