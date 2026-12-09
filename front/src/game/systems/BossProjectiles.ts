import type * as Phaser from "phaser";

import { AudioManager } from "../audio";
import type { SfxKey } from "../audio/types";
import { BOSS } from "../objects/BossConfig";
import type { BossSparks } from "./BossSparks";
import { aimDirection, bossBox, type Point, volleyShots } from "./boss";
import { type Box, boxesOverlap } from "./laser";

/** What the drills and the orb need from the boss and the scene. */
export interface BossProjectileHooks {
  /** Whether a tile of the map's collision layers is at `x`, `y`, in world px. */
  isSolid(x: number, y: number): boolean;
  /** Marli's body, in world px. */
  playerBody(): Box;
  /** A drill or an orb reached Marli. */
  onPlayerHit(): void;
}

/** What the drills and the orbs break into, each in its own colors. */
export interface ProjectileSparks {
  drill: BossSparks;
  orb: BossSparks;
}

interface Shot {
  sprite: Phaser.GameObjects.Sprite;
  /** What it breaks into where it stops. */
  sparks: BossSparks;
  /** What it sounds like when a wall or Marli stops it. */
  impactSound: SfxKey;
  /** Where it flies, one unit long. */
  direction: Point;
  /** In world px per second. */
  speed: number;
  /** From its middle to its front, along its way, in world px. */
  reach: number;
  /** Game time it has flown, in ms. */
  flownMs: number;
}

/**
 * The drills and the orbs the boss throws. Each flies straight, a drill
 * turned toward where it goes, through everything but the map's collision
 * layers and Marli. On either, it stops and breaks into sparks. One that
 * meets neither is gone after `BOSS.PROJECTILE.MAX_FLIGHT_MS`. Everything
 * counts the scene's frame time, so it stops while the game is paused.
 */
export class BossProjectiles {
  private readonly flying = new Set<Shot>();
  /** In world px per second. */
  private readonly drillSpeed: number;
  private readonly orbSpeed: number;
  /** The longest move between two checks, in world px. */
  private readonly maxStep: number;

  /** The `sparks` go with the projectiles. */
  constructor(
    private readonly scene: Phaser.Scene,
    private readonly hooks: BossProjectileHooks,
    mapScale: number,
    private readonly sparks: ProjectileSparks,
  ) {
    this.drillSpeed = BOSS.PROJECTILE.SPEED * mapScale;
    this.orbSpeed = BOSS.ORB.SPEED * mapScale;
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
      this.flying.add({
        sprite,
        sparks: this.sparks.drill,
        impactSound: PROJECTILE.IMPACT_SOUND,
        direction: shot.direction,
        speed: this.drillSpeed,
        // The drill's art points along its way.
        reach: sprite.displayHeight / 2,
        flownMs: 0,
      });
    }
  }

  /**
   * An orb from `from`, in world px, toward the middle of Marli's body as
   * it is now.
   */
  throwOrb(from: Point) {
    const body = this.hooks.playerBody();
    const target = {
      x: (body.left + body.right) / 2,
      y: (body.top + body.bottom) / 2,
    };
    const sprite = this.scene.add
      .sprite(from.x, from.y, BOSS.ORB.TEXTURE.key)
      .setScale(BOSS.SCALE)
      .setDepth(BOSS.PROJECTILE.DEPTH);
    this.flying.add({
      sprite,
      sparks: this.sparks.orb,
      impactSound: BOSS.ORB.IMPACT_SOUND,
      direction: aimDirection(from, target),
      speed: this.orbSpeed,
      reach: sprite.displayWidth / 2,
      flownMs: 0,
    });
  }

  /** Per frame, with the frame's game time in ms. */
  update(delta: number) {
    for (const shot of [...this.flying]) this.fly(shot, delta);
  }

  /** Every drill and orb in flight breaks into sparks where it is. */
  burstAll() {
    for (const shot of [...this.flying]) this.burst(shot);
  }

  /**
   * Moves the shot along its way, `delta` of game time, in steps of
   * `maxStep` at most. It stops at the first step that takes its front into
   * a wall or its body onto Marli.
   */
  private fly(shot: Shot, delta: number) {
    const { sprite, direction } = shot;
    shot.flownMs += delta;
    if (shot.flownMs > BOSS.PROJECTILE.MAX_FLIGHT_MS) {
      this.flying.delete(shot);
      sprite.destroy();
      return;
    }

    const distance = (shot.speed * delta) / 1000;
    const steps = Math.max(1, Math.ceil(distance / this.maxStep));
    const step = distance / steps;
    for (let i = 0; i < steps; i++) {
      sprite.setPosition(
        sprite.x + direction.x * step,
        sprite.y + direction.y * step,
      );
      if (this.frontInWall(shot)) {
        this.hit(shot);
        return;
      }
      if (this.onPlayer(sprite)) {
        this.hit(shot);
        this.hooks.onPlayerHit();
        return;
      }
    }
  }

  /** Its front, `reach` ahead of its middle, is in a wall. */
  private frontInWall({ sprite, direction, reach }: Shot): boolean {
    return this.hooks.isSolid(
      sprite.x + direction.x * reach,
      sprite.y + direction.y * reach,
    );
  }

  /**
   * A square as wide as the shot, on its middle, meets Marli's body. The
   * square stays the same whichever way a drill points.
   */
  private onPlayer(sprite: Phaser.GameObjects.Sprite): boolean {
    const size = sprite.displayWidth;
    return boxesOverlap(
      bossBox(sprite.x, sprite.y, size, size),
      this.hooks.playerBody(),
    );
  }

  /**
   * A wall or Marli stops it. Its sound plays here and not in `burst`, so
   * the end of the fight does not play eight impacts at once.
   */
  private hit(shot: Shot) {
    AudioManager.playSfx(shot.impactSound);
    this.burst(shot);
  }

  /**
   * It breaks into sparks from its middle and goes. Its front may be in the
   * wall already, and a spark born in a wall stays stuck there.
   */
  private burst(shot: Shot) {
    this.flying.delete(shot);
    const { sprite } = shot;
    shot.sparks.burst(sprite.x, sprite.y);
    sprite.destroy();
  }

  destroy() {
    for (const { sprite } of this.flying) sprite.destroy();
    this.flying.clear();
    this.sparks.drill.destroy();
    this.sparks.orb.destroy();
  }
}
