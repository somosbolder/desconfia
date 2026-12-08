import * as Phaser from "phaser";
import { AudioManager } from "../audio";
import type { Laser } from "../objects/Laser";
import { LASER } from "../objects/LaserConfig";
import type { Player } from "../objects/Player";
import { PLAYER_DAMAGE } from "../objects/PlayerConfig";
import { laserHitting } from "./laser";

/** What the scene does for the lasers. */
export interface LaserSystemHooks {
  /** Where Marli respawns after a hit from `laser`, in world px. */
  respawnAt(laser: Laser): { x: number; y: number };
  /** Puts back what she carries, while the screen is black. */
  returnHeldItems(): void;
  /** A hit. `hitCount` counts the level's hits so far, this one included. */
  onHit(laser: Laser, hitCount: number): void;
}

/**
 * Turns the map's lasers on and off and sends Marli back when one hits
 * her. The cycle counts the scene's frame time, so it stops while the game
 * is paused. A hit holds her, flashes her red and fades the screen out. In
 * the dark she moves to the respawn point at rest, the screen fades back
 * in and a ring grows around her before she moves again. Others can send
 * her back the same way, as the boss does when it touches her.
 */
export class LaserSystem {
  private elapsedMs = 0;
  private respawning = false;
  private hitCount = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly lasers: readonly Laser[],
    private readonly player: Player,
    private readonly mapScale: number,
    private readonly hooks: LaserSystemHooks,
  ) {}

  /** Per frame, with the frame's game time in ms. */
  update(delta: number) {
    this.elapsedMs += delta;
    for (const laser of this.lasers) laser.step(this.elapsedMs);

    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const laser = laserHitting(
      this.lasers,
      body,
      this.canBeHit(body),
      this.respawning,
    );
    if (laser) this.respawn(laser);
  }

  /**
   * She can be hit only while she can move herself, so not in a talk, a
   * ride, a walk up to someone, a hold or a phone call.
   */
  private canBeHit(body: Phaser.Physics.Arcade.Body): boolean {
    const player = this.player;
    return (
      body.enable &&
      !player.isDead &&
      !player.isHeld &&
      !player.isInDialogue &&
      !player.isRiding &&
      !player.isApproaching &&
      !player.isOnPhone
    );
  }

  private respawn(laser: Laser) {
    this.hitCount += 1;
    this.hooks.onHit(laser, this.hitCount);
    this.knockBack(() => this.hooks.respawnAt(laser));
  }

  /**
   * Sends Marli back to `spot` the way a laser hit does, as when the boss
   * touches her. It counts no laser hit. False, and nothing happens, while
   * she cannot be hit or a hit is already taking her back.
   */
  sendBack(spot: { x: number; y: number }): boolean {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    if (this.respawning || !this.canBeHit(body)) return false;
    this.knockBack(() => spot);
    return true;
  }

  /**
   * Holds her, flashes her red and fades the screen out. In the dark she
   * moves at rest to the spot `spotFor` gives, and she moves again once the
   * screen is back and the ring played.
   */
  private knockBack(spotFor: () => { x: number; y: number }) {
    this.respawning = true;
    const player = this.player;
    const body = player.body as Phaser.Physics.Arcade.Body;
    player.isHeld = true;
    body.stop();
    body.setAllowGravity(false);
    player.setTint(PLAYER_DAMAGE.HIT_TINT);
    const camera = this.scene.cameras.main;
    camera.shake(LASER.HIT.SHAKE_MS, LASER.HIT.SHAKE_INTENSITY);
    AudioManager.playSfx(LASER.HIT.SOUND, LASER.HIT.SOUND_VOLUME);

    this.scene.time.delayedCall(LASER.HIT.FLASH_MS, () => {
      player.clearTint();
      camera.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        this.hooks.returnHeldItems();
        const spot = spotFor();
        body.reset(spot.x, spot.y);
        body.setAllowGravity(true);
        // The camera follows her with a lag, so it jumps there in the dark.
        camera.centerOn(
          player.x - camera.followOffset.x,
          player.y - camera.followOffset.y,
        );
        camera.once(Phaser.Cameras.Scene2D.Events.FADE_IN_COMPLETE, () =>
          this.playRespawnGlow(spot, () => {
            player.isHeld = false;
            this.respawning = false;
          }),
        );
        camera.fadeIn(LASER.RESPAWN.FADE_MS);
      });
      camera.fadeOut(LASER.RESPAWN.FADE_MS);
    });
  }

  /** A ring grows and fades around the respawn point, then `done` runs. */
  private playRespawnGlow(spot: { x: number; y: number }, done: () => void) {
    const ring = this.scene.add
      .circle(spot.x, spot.y, LASER.RESPAWN.GLOW_RADIUS * this.mapScale)
      .setStrokeStyle(this.mapScale, LASER.RESPAWN.GLOW_COLOR)
      .setDepth(LASER.DEPTH)
      .setScale(0.2);
    this.scene.tweens.add({
      targets: ring,
      scale: 1,
      alpha: 0,
      duration: LASER.RESPAWN.GLOW_MS,
      ease: "Quad.easeOut",
      onComplete: () => {
        ring.destroy();
        done();
      },
    });
  }
}
