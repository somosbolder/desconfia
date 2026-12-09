import * as Phaser from "phaser";

import { BOSS } from "../objects/BossConfig";
import { bossBox, type Point, volleyShots } from "./boss";
import { type Box, boxesOverlap } from "./laser";

/** What the drills need from the boss and the scene. */
export interface BossProjectileHooks {
  /** Whether a tile of the map's collision layers is at `x`, `y`, in world px. */
  isSolid(x: number, y: number): boolean;
  /** Marli's body, in world px. */
  playerBody(): Box;
  /** A drill reached Marli. */
  onPlayerHit(): void;
}

interface Drill {
  sprite: Phaser.GameObjects.Sprite;
  /** Where it flies, one unit long. */
  direction: Point;
  /** Game time it has flown, in ms. */
  flownMs: number;
}

/**
 * The drills the boss throws. Each flies straight, turned toward where it
 * goes, through everything but the map's collision layers and Marli. On
 * either, it stops and bursts where it is. One that meets neither is gone
 * after `BOSS.PROJECTILE.MAX_FLIGHT_MS`. Everything counts the scene's frame
 * time, so it stops while the game is paused.
 */
export class BossProjectiles {
  private readonly flying = new Set<Drill>();
  /** Playing their burst, until it ends. */
  private readonly bursting = new Set<Phaser.GameObjects.Sprite>();
  /** In world px per second. */
  private readonly speed: number;
  /** The longest move between two checks, in world px. */
  private readonly maxStep: number;

  /** `burstAnim` is the key of the burst animation, which the boss makes. */
  constructor(
    private readonly scene: Phaser.Scene,
    private readonly hooks: BossProjectileHooks,
    mapScale: number,
    private readonly burstAnim: string,
  ) {
    this.speed = BOSS.PROJECTILE.SPEED * mapScale;
    this.maxStep = BOSS.PROJECTILE.STEP * mapScale;
  }

  /** A drill each of eight ways, from the edges of `box`, in world px. */
  throwVolley(box: Box) {
    const { PROJECTILE } = BOSS;
    for (const shot of volleyShots(box)) {
      const sprite = this.scene.add
        .sprite(shot.x, shot.y, PROJECTILE.TEXTURE.key)
        .setScale(BOSS.SCALE)
        .setRotation(shot.rotation)
        .setDepth(PROJECTILE.DEPTH);
      this.flying.add({ sprite, direction: shot.direction, flownMs: 0 });
    }
  }

  /** Per frame, with the frame's game time in ms. */
  update(delta: number) {
    for (const drill of [...this.flying]) this.fly(drill, delta);
  }

  /** Every drill in flight bursts where it is. */
  burstAll() {
    for (const drill of [...this.flying]) this.burst(drill);
  }

  /**
   * Moves the drill along its way, `delta` of game time, in steps of
   * `maxStep` at most. It stops at the first step that takes its tip into a
   * wall or its body onto Marli.
   */
  private fly(drill: Drill, delta: number) {
    const { sprite, direction } = drill;
    drill.flownMs += delta;
    if (drill.flownMs > BOSS.PROJECTILE.MAX_FLIGHT_MS) {
      this.flying.delete(drill);
      sprite.destroy();
      return;
    }

    const distance = (this.speed * delta) / 1000;
    const steps = Math.max(1, Math.ceil(distance / this.maxStep));
    const step = distance / steps;
    for (let i = 0; i < steps; i++) {
      sprite.setPosition(
        sprite.x + direction.x * step,
        sprite.y + direction.y * step,
      );
      if (this.tipInWall(drill)) {
        this.burst(drill);
        return;
      }
      if (this.onPlayer(sprite)) {
        this.burst(drill);
        this.hooks.onPlayerHit();
        return;
      }
    }
  }

  /** Its tip, half its length ahead of its middle, is in a wall. */
  private tipInWall({ sprite, direction }: Drill): boolean {
    const half = sprite.displayHeight / 2;
    return this.hooks.isSolid(
      sprite.x + direction.x * half,
      sprite.y + direction.y * half,
    );
  }

  /**
   * A square as wide as the drill, on its middle, meets Marli's body. The
   * square stays the same whichever way the drill points.
   */
  private onPlayer(sprite: Phaser.GameObjects.Sprite): boolean {
    const size = sprite.displayWidth;
    return boxesOverlap(
      bossBox(sprite.x, sprite.y, size, size),
      this.hooks.playerBody(),
    );
  }

  /** It stops and plays its burst where it is, then goes. */
  private burst(drill: Drill) {
    this.flying.delete(drill);
    const { sprite } = drill;
    if (!this.scene.anims.exists(this.burstAnim)) {
      sprite.destroy();
      return;
    }
    this.bursting.add(sprite);
    sprite.once(
      Phaser.Animations.Events.ANIMATION_COMPLETE_KEY + this.burstAnim,
      () => {
        this.bursting.delete(sprite);
        sprite.destroy();
      },
    );
    sprite.play(this.burstAnim);
  }

  destroy() {
    for (const { sprite } of this.flying) sprite.destroy();
    for (const sprite of this.bursting) sprite.destroy();
    this.flying.clear();
    this.bursting.clear();
  }
}
