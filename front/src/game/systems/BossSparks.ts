import * as Phaser from "phaser";

import { BOSS } from "../objects/BossConfig";
import { bounceOnTiles, type SparkTerrain } from "./boss";

/**
 * Bounces each spark off the map's tiles. Phaser runs it on every particle
 * of the emitter, right after the particle moved, and particles have no
 * tile collision of their own.
 */
class TileBounce extends Phaser.GameObjects.Particles.ParticleProcessor {
  constructor(private readonly terrain: SparkTerrain) {
    super();
  }

  update(
    particle: Phaser.GameObjects.Particles.Particle,
    _delta: number,
    step: number,
  ) {
    const { BOUNCE, FRICTION } = BOSS.SPARKS;
    bounceOnTiles(particle, step, this.terrain, BOUNCE, FRICTION);
  }
}

/**
 * The sparks a drill or an orb of the boss breaks into, in `tints`. They fly
 * out every way, fall with gravity, bounce on the map's collision layers and
 * land on its one-way platforms, then fade out. Every burst shares one
 * emitter, made at the first burst: by then the scene has lit the objects it
 * had, so the sparks stay unlit like the drills and the orb.
 */
export class BossSparks {
  private emitter: Phaser.GameObjects.Particles.ParticleEmitter | null = null;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly terrain: SparkTerrain,
    private readonly mapScale: number,
    private readonly tints: readonly number[],
  ) {}

  /** The sparks of one drill or orb, from `x`, `y`, in world px. */
  burst(x: number, y: number) {
    const emitter = this.emitter ?? this.createEmitter();
    emitter.explode(BOSS.SPARKS.COUNT, x, y);
  }

  /**
   * At 0, 0, so a spark's position is in world px, as the tiles need. It
   * only emits on a burst.
   */
  private createEmitter(): Phaser.GameObjects.Particles.ParticleEmitter {
    const { SPARKS } = BOSS;
    this.ensureTexture();
    const scale = this.mapScale;
    const emitter = this.scene.add
      .particles(0, 0, SPARKS.TEXTURE, {
        emitting: false,
        speed: { min: SPARKS.SPEED.min * scale, max: SPARKS.SPEED.max * scale },
        angle: { min: 0, max: 360 },
        gravityY: SPARKS.GRAVITY * scale,
        lifespan: { ...SPARKS.LIFESPAN },
        scale: SPARKS.SIZE * BOSS.SCALE,
        alpha: { start: 1, end: 0, ease: "Quad.easeIn" },
        tint: [...this.tints],
      })
      .setDepth(BOSS.PROJECTILE.DEPTH);
    emitter.addParticleProcessor(new TileBounce(this.terrain));
    this.emitter = emitter;
    return emitter;
  }

  /** One white px, which the emitter scales to a spark and tints. */
  private ensureTexture() {
    const key = BOSS.SPARKS.TEXTURE;
    if (this.scene.textures.exists(key)) return;
    const graphics = this.scene.add.graphics();
    graphics.fillStyle(0xffffff, 1);
    graphics.fillRect(0, 0, 1, 1);
    graphics.generateTexture(key, 1, 1);
    graphics.destroy();
  }

  destroy() {
    this.emitter?.destroy();
    this.emitter = null;
  }
}
