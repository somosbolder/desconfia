import * as Phaser from "phaser";
import {
  type Box,
  initialPlatformState,
  type PlatformPath,
  type PlatformState,
  type PlatformTrack,
  platformHeading,
  platformTrack,
  type RiddenPlatform,
  stepPlatform,
  touchesLeadingFace,
  travelledAlong,
} from "../systems/movingPlatform";
import { MOVING_PLATFORM } from "./MovingPlatformConfig";

/**
 * What a platform looks like: a loaded image, drawn at the map's scale, or
 * the stand-in rectangle with its size in world px.
 */
export type PlatformLook =
  | { textureKey: string }
  | { width: number; height: number };

/**
 * A platform from Tiled that moves along a straight path and back. Its body
 * is immovable and has no gravity, and it moves by velocity, so Arcade
 * resolves its collisions with Marli. The body covers the platform as
 * drawn: the image at the map's scale, or the stand-in rectangle. A
 * `oneWay` platform collides only on its top, so it never pushes Marli
 * from the side or from below. `MovingPlatformSystem` steps it.
 */
export class MovingPlatform
  extends Phaser.GameObjects.Image
  implements RiddenPlatform
{
  declare body: Phaser.Physics.Arcade.Body;

  lastVelocityX = 0;

  private readonly track: PlatformTrack;
  private pathState: PlatformState;
  private readonly startX: number;
  private readonly startY: number;
  /** Its velocity for the step about to run, before Arcade touches it. */
  private velocityX = 0;
  /**
   * Arcade stopped it against Marli, pinned to a wall or a ceiling. It
   * stays put while she still touches its leading face.
   */
  private pinned = false;

  /** `x` and `y` are its top left corner, in world px. */
  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    look: PlatformLook,
    path: PlatformPath,
    scale: number,
    readonly oneWay: boolean,
  ) {
    const hasImage = "textureKey" in look;
    super(
      scene,
      x,
      y,
      hasImage ? look.textureKey : MOVING_PLATFORM.PLACEHOLDER.TEXTURE,
    );
    this.setOrigin(0, 0);
    if (hasImage) {
      this.setScale(scale);
    } else {
      this.setDisplaySize(look.width, look.height);
      this.setTint(MOVING_PLATFORM.PLACEHOLDER.COLOR);
      this.setAlpha(MOVING_PLATFORM.PLACEHOLDER.ALPHA);
    }
    this.setDepth(MOVING_PLATFORM.DEPTH);
    scene.add.existing(this);
    // Arcade sizes the body from the frame and the scale set above.
    scene.physics.add.existing(this);
    this.body.setImmovable(true);
    this.body.setAllowGravity(false);
    if (oneWay) {
      this.body.checkCollision.down = false;
      this.body.checkCollision.left = false;
      this.body.checkCollision.right = false;
    }

    this.track = platformTrack(path, scale);
    this.pathState = initialPlatformState(path);
    this.startX = this.body.x;
    this.startY = this.body.y;
  }

  get box(): Box {
    return this.body;
  }

  get velocityY(): number {
    return this.body.velocity.y;
  }

  get previousTop(): number {
    return this.body.prev.y;
  }

  /**
   * Sets its velocity for the next physics step of `dt` seconds, from where
   * the step that just ran left it. `rider` is Marli's body.
   */
  step(dt: number, rider: Box | null) {
    const body = this.body;
    this.lastVelocityX = this.velocityX;

    // Arcade pushes it back and flags the side when it moves into Marli
    // while she is blocked on the other side.
    const heading = platformHeading(this.pathState, this.track);
    const blocked =
      (heading.x > 0 && body.blocked.right) ||
      (heading.x < 0 && body.blocked.left) ||
      (heading.y < 0 && body.blocked.up) ||
      (heading.y > 0 && body.blocked.down);
    if (blocked) {
      this.pinned = true;
    } else if (this.pinned) {
      this.pinned =
        rider !== null && touchesLeadingFace(rider, body, heading.x, heading.y);
    }

    const travelled = travelledAlong(
      this.track,
      body.x - this.startX,
      body.y - this.startY,
    );
    const next = stepPlatform(
      this.pathState,
      this.track,
      travelled,
      dt,
      this.pinned,
    );
    this.pathState = next.state;
    this.velocityX = next.vx;
    body.setVelocity(next.vx, next.vy);
  }
}
