import * as Phaser from "phaser";
import type { MovingPlatform } from "../objects/MovingPlatform";
import type { Player } from "../objects/Player";
import { type RideState, stepRide } from "./movingPlatform";

/**
 * Moves the map's platforms and keeps Marli on them. It runs at the end of
 * each physics step, after Arcade separates the bodies, so it reads where
 * they ended up and sets the velocities of the next step. Physics steps at
 * a fixed rate, so platforms move the same at any frame rate.
 *
 * Create it after the tile colliders. Arcade stops a platform that pushes
 * Marli into a wall only once the tiles have flagged her as blocked in that
 * step.
 */
export class MovingPlatformSystem {
  private ride: RideState<MovingPlatform> = { platform: null, momentumX: 0 };

  constructor(
    scene: Phaser.Scene,
    private readonly platforms: MovingPlatform[],
    private readonly player: Player,
  ) {
    // Marli goes first, so her gravity has Arcade separate the vertical
    // axis first and carry her along the platform's horizontal move.
    scene.physics.add.collider(player, platforms);
    scene.physics.world.on(
      Phaser.Physics.Arcade.Events.WORLD_STEP,
      this.step,
      this,
    );
  }

  private step(dt: number) {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    for (const platform of this.platforms) {
      platform.step(dt, body);
    }

    const next = stepRide(
      this.ride,
      {
        box: body,
        previousBottom: body.prev.y + body.height,
        blocked: body.blocked,
        falls: body.allowGravity,
      },
      this.platforms,
      dt,
    );
    this.ride = next.state;
    this.player.platformVelocityY = next.velocityY;
    if (next.velocityY !== null) body.velocity.y = next.velocityY;
    if (next.shiftX !== 0) {
      body.x += next.shiftX;
      body.updateCenter();
    }
  }
}
