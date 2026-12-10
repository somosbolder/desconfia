import type * as Phaser from "phaser";
import { AudioManager } from "../audio";
import type { Player } from "../objects/Player";
import { WEIGHT_BUTTON } from "../objects/WeightButtonConfig";
import { tiledObjectType } from "./ObjectLayerProcessor";
import {
  buttonPress,
  plateHeight,
  readWeightButtonSettings,
  standsOnButton,
  type WeightButtonSettings,
} from "./weightButton";

/** A `Door` from Tiled: a wall with a static body until it opens. */
interface DoorEntry {
  image: Phaser.GameObjects.Image;
  open: boolean;
}

interface ButtonEntry {
  settings: WeightButtonSettings;
  /** The plate's span and the floor's surface under it, in world px. */
  left: number;
  right: number;
  floorY: number;
  plate: Phaser.GameObjects.Graphics;
  /** The plate's collision, from its top down to the floor. */
  zone: Phaser.GameObjects.Zone;
  door: DoorEntry | null;
  /** How far it is pressed, from 0 up to `requiredWeight`. */
  press: number;
  /** It opened its door and stays down. */
  latched: boolean;
}

/**
 * The map's weight buttons and the doors they open. The plate of a button
 * holds Marli only from above, so she lands on it with a jump and walks
 * through it along the floor. Standing on it, she presses it by the weight
 * of the context blocks she carries, and she sinks with the plate. At the
 * button's `requiredWeight` it locks down and its door shrinks up into its
 * top edge, and stays open for the rest of the level.
 */
export class WeightButtonSystem {
  private readonly buttons: ButtonEntry[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    layers: Phaser.Tilemaps.ObjectLayer[],
    player: Player,
    private readonly mapScale: number,
  ) {
    const objects = layers.flatMap((layer) =>
      layer.objects.map((obj) => ({ obj, layerName: layer.name })),
    );
    const isType = (type: string) => (entry: (typeof objects)[number]) =>
      tiledObjectType(entry.obj, entry.layerName) === type.toLowerCase();

    const doors = new Map<number, DoorEntry>();
    for (const { obj } of objects.filter(isType(WEIGHT_BUTTON.DOOR_TYPE))) {
      doors.set(obj.id, this.createDoor(obj));
    }
    if (doors.size > 0) {
      scene.physics.add.collider(
        player,
        [...doors.values()].map((door) => door.image),
      );
    }

    for (const { obj } of objects.filter(isType(WEIGHT_BUTTON.TYPE))) {
      const settings = readWeightButtonSettings(obj);
      const door = settings.doorId === null ? null : doors.get(settings.doorId);
      if (!door) {
        console.warn(
          `[WeightButton] "${obj.name}" opens no Door: its door property is empty or names no Door object`,
        );
      }
      this.buttons.push(this.createButton(obj, settings, door ?? null));
    }
    if (this.buttons.length > 0) {
      scene.physics.add.collider(
        player,
        this.buttons.map((button) => button.zone),
      );
    }
  }

  get isEmpty(): boolean {
    return this.buttons.length === 0;
  }

  /**
   * Per frame, with Marli's body, or null while she cannot press a button,
   * and the weight she carries.
   */
  update(body: Phaser.Physics.Arcade.Body | null, weight: number) {
    const onGround = body !== null && (body.blocked.down || body.touching.down);
    for (const button of this.buttons) {
      const topY = this.plateTop(button);
      const standing =
        onGround &&
        standsOnButton(
          body,
          { left: button.left, right: button.right, topY },
          WEIGHT_BUTTON.STAND_TOLERANCE,
        );
      const press = buttonPress(
        standing,
        weight,
        button.settings.requiredWeight,
        button.latched,
      );
      if (press !== button.press) {
        button.press = press;
        this.placePlate(button);
        // She stays on the plate as it sinks or rises under her.
        if (standing) {
          body.y += this.plateTop(button) - topY;
          body.updateCenter();
        }
      }
      if (!button.latched && press === button.settings.requiredWeight) {
        button.latched = true;
        if (button.door) this.openDoor(button.door);
      }
    }
  }

  /** A Tiled rectangle, in map px, filled by the wall. */
  private createDoor(obj: Phaser.Types.Tilemaps.TiledObject): DoorEntry {
    const scale = this.mapScale;
    const image = this.scene.add
      .image(
        (obj.x ?? 0) * scale,
        (obj.y ?? 0) * scale,
        WEIGHT_BUTTON.DOOR_LOOK.TEXTURE,
      )
      .setOrigin(0, 0)
      .setDisplaySize((obj.width ?? 0) * scale, (obj.height ?? 0) * scale)
      .setTint(WEIGHT_BUTTON.DOOR_LOOK.COLOR)
      .setAlpha(WEIGHT_BUTTON.DOOR_LOOK.ALPHA)
      .setDepth(WEIGHT_BUTTON.DEPTH);
    // A static body takes the size and place of the image as drawn.
    this.scene.physics.add.existing(image, true);
    return { image, open: false };
  }

  /** A Tiled point, in map px, on the floor's surface under its middle. */
  private createButton(
    obj: Phaser.Types.Tilemaps.TiledObject,
    settings: WeightButtonSettings,
    door: DoorEntry | null,
  ): ButtonEntry {
    const { LOOK } = WEIGHT_BUTTON;
    const scale = this.mapScale;
    const x = (obj.x ?? 0) * scale;
    const floorY = (obj.y ?? 0) * scale;

    this.scene.add
      .graphics()
      .setDepth(WEIGHT_BUTTON.DEPTH)
      .fillStyle(LOOK.BASE_COLOR)
      .fillRect(
        x - (LOOK.WIDTH * scale) / 2,
        floorY - LOOK.BASE_HEIGHT * scale,
        LOOK.WIDTH * scale,
        LOOK.BASE_HEIGHT * scale,
      );

    const plateHalfWidth = (LOOK.PLATE_WIDTH * scale) / 2;
    const zone = this.scene.add.zone(x - plateHalfWidth, floorY, 0, 0);
    zone.setOrigin(0, 0);
    this.scene.physics.add.existing(zone, true);
    // Only its top holds Marli, so she walks through its sides.
    const zoneBody = zone.body as Phaser.Physics.Arcade.StaticBody;
    zoneBody.checkCollision.down = false;
    zoneBody.checkCollision.left = false;
    zoneBody.checkCollision.right = false;

    const button: ButtonEntry = {
      settings,
      left: x - plateHalfWidth,
      right: x + plateHalfWidth,
      floorY,
      plate: this.scene.add.graphics().setDepth(WEIGHT_BUTTON.DEPTH),
      zone,
      door,
      press: 0,
      latched: false,
    };
    this.placePlate(button);
    return button;
  }

  /** The top of the plate as pressed now, in world px. */
  private plateTop(button: ButtonEntry): number {
    const { LOOK } = WEIGHT_BUTTON;
    const height = plateHeight(button.press, button.settings.requiredWeight);
    return button.floorY - (LOOK.BASE_HEIGHT + height) * this.mapScale;
  }

  /**
   * Draws the plate on the base, sunk by how far the button is pressed, and
   * fits its collision to it.
   */
  private placePlate(button: ButtonEntry) {
    const { LOOK } = WEIGHT_BUTTON;
    const top = this.plateTop(button);
    const width = button.right - button.left;
    const full = button.press === button.settings.requiredWeight;
    button.plate
      .clear()
      .fillStyle(full ? LOOK.PRESSED_COLOR : LOOK.PLATE_COLOR)
      .fillRect(
        button.left,
        top,
        width,
        button.floorY - LOOK.BASE_HEIGHT * this.mapScale - top,
      );
    button.zone
      .setPosition(button.left, top)
      .setSize(width, button.floorY - top);
    (
      button.zone.body as Phaser.Physics.Arcade.StaticBody
    ).updateFromGameObject();
  }

  /** Shrinks the wall up into its top edge, then lets Marli through. */
  private openDoor(door: DoorEntry) {
    if (door.open) return;
    door.open = true;
    AudioManager.playSfx(
      WEIGHT_BUTTON.OPEN_SOUND,
      WEIGHT_BUTTON.OPEN_SOUND_VOLUME,
    );
    this.scene.tweens.add({
      targets: door.image,
      displayHeight: 0,
      duration: WEIGHT_BUTTON.OPEN_MS,
      ease: "Sine.easeInOut",
      onComplete: () => {
        (door.image.body as Phaser.Physics.Arcade.StaticBody).enable = false;
        door.image.setVisible(false);
      },
    });
  }
}
