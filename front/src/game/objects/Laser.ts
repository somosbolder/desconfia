import * as Phaser from "phaser";
import {
  type Box,
  beamBox,
  crackleOffsets,
  DIRECTION_VECTORS,
  firedPhase,
  type LaserPhase,
  type LaserSettings,
  type LaserSprite,
  laserPhase,
  laserSprites,
} from "../systems/laser";
import { LASER } from "./LaserConfig";

/**
 * A laser from Tiled: a beam that leaves the object's point and turns on
 * and off in a cycle. A switch can take it over instead: then it stays off
 * until the switch fires it. A canon sits behind the point, and a receptor
 * at the end of the beam when the object asks for one. The beam is a
 * crackling magenta ray, drawn each frame. `LaserSystem` steps it and
 * checks the hits.
 */
export class Laser extends Phaser.GameObjects.Container {
  /** The Tiled name, or the Tiled id without one. */
  readonly laserId: string;
  /** The Tiled id of the respawn point, or null for the map's spawn. */
  readonly respawnPointId: number | null;
  /** The area that hits Marli, in world px. */
  readonly beam: Box;

  phase: LaserPhase = "off";

  private readonly settings: LaserSettings;
  private readonly mapScale: number;
  private readonly beamLength: number;
  /** Along the beam, from the emitter. */
  private readonly along: { x: number; y: number };
  /** Across the beam, the side its crackle swings to. */
  private readonly across: { x: number; y: number };
  private readonly graphics: Phaser.GameObjects.Graphics;
  private offsets: number[] = [];
  private nextCrackleAt = 0;
  /** Game time of the last step, in ms. */
  private elapsedMs = 0;
  /** While a switch holds it: on until this game time, in ms. */
  private firedUntilMs: number | null = null;

  static preload(scene: Phaser.Scene) {
    for (const sprite of Object.values(LASER.SPRITES)) {
      scene.load.image(sprite.key, sprite.path);
    }
  }

  /** `x` and `y` are the emitter, in world px. */
  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    laserId: string,
    settings: LaserSettings,
    respawnPointId: number | null,
    scale: number,
  ) {
    super(scene, x, y);
    this.laserId = laserId;
    this.settings = settings;
    this.respawnPointId = respawnPointId;
    this.mapScale = scale;
    this.beamLength = settings.range * scale;
    this.along = DIRECTION_VECTORS[settings.direction];
    this.across = { x: -this.along.y, y: this.along.x };
    this.beam = beamBox(
      x,
      y,
      settings.direction,
      this.beamLength,
      LASER.BEAM_THICKNESS * scale,
    );

    this.graphics = scene.add.graphics().setBlendMode(Phaser.BlendModes.ADD);
    this.add(this.graphics);
    // Added after the beam, so its glow does not paint over them.
    const sprites = laserSprites(settings.direction);
    this.addSprite(sprites.canon, 0, 0);
    if (settings.receptor) {
      this.addSprite(
        sprites.receptor,
        this.along.x * this.beamLength,
        this.along.y * this.beamLength,
      );
    }
    this.setDepth(LASER.DEPTH);
    scene.add.existing(this);
  }

  /** An image at `x`, `y` from the emitter, in world px. */
  private addSprite(sprite: LaserSprite, x: number, y: number) {
    const image = this.scene.add
      .image(x, y, LASER.SPRITES[sprite.sprite].key)
      .setOrigin(sprite.originX, sprite.originY)
      .setFlip(sprite.flipX, sprite.flipY)
      .setScale(this.mapScale);
    this.add(image);
  }

  /**
   * A switch takes the laser over: it drops its Tiled cycle and stays off
   * until `fire`.
   */
  holdOff() {
    this.firedUntilMs ??= 0;
  }

  /** Turns a laser a switch holds on for `durationMs` of game time. */
  fire(durationMs: number) {
    this.firedUntilMs = this.elapsedMs + durationMs;
  }

  /** Sets the phase and draws the beam for `elapsedMs` of game time. */
  step(elapsedMs: number) {
    this.elapsedMs = elapsedMs;
    this.phase =
      this.firedUntilMs === null
        ? laserPhase(elapsedMs, this.settings)
        : firedPhase(elapsedMs, this.firedUntilMs);
    const g = this.graphics;
    g.clear();
    if (this.phase === "warning") {
      if (Math.floor(elapsedMs / LASER.WARNING_BLINK_MS) % 2 === 0) {
        this.drawWarning();
      }
    } else if (this.phase === "on") {
      if (elapsedMs >= this.nextCrackleAt || this.offsets.length === 0) {
        this.offsets = crackleOffsets(
          this.beamLength,
          LASER.LOOK.CRACKLE_STEP * this.mapScale,
          LASER.LOOK.CRACKLE_AMPLITUDE * this.mapScale,
        );
        this.nextCrackleAt = elapsedMs + LASER.LOOK.CRACKLE_MS;
      }
      this.drawBeam();
    }
  }

  /** A thin straight line, the length of the beam. */
  private drawWarning() {
    const look = LASER.LOOK;
    const g = this.graphics;
    g.lineStyle(
      look.WARNING_WIDTH * this.mapScale,
      look.GLOW_COLOR,
      look.WARNING_ALPHA,
    );
    g.lineBetween(
      0,
      0,
      this.along.x * this.beamLength,
      this.along.y * this.beamLength,
    );
  }

  /** The crackling ray in three strokes, and the sparks at its end. */
  private drawBeam() {
    const look = LASER.LOOK;
    const points = this.crackPoints();
    this.strokeLine(points, look.GLOW_WIDTH, look.GLOW_COLOR, look.GLOW_ALPHA);
    this.strokeLine(
      points,
      look.STROKE_WIDTH,
      look.GLOW_COLOR,
      look.STROKE_ALPHA,
    );
    this.strokeLine(points, look.CORE_WIDTH, look.CORE_COLOR, 1);

    // The sparks fly back from the end, to either side.
    const end = points[points.length - 1];
    const g = this.graphics;
    g.lineStyle(look.CORE_WIDTH * this.mapScale, look.GLOW_COLOR, 1);
    for (let i = 0; i < look.SPARK_COUNT; i++) {
      const back = Math.random() * look.SPARK_LENGTH * this.mapScale;
      const side = (Math.random() * 2 - 1) * look.SPARK_LENGTH * this.mapScale;
      g.lineBetween(
        end.x,
        end.y,
        end.x - this.along.x * back + this.across.x * side,
        end.y - this.along.y * back + this.across.y * side,
      );
    }
  }

  /** The bends of the crackle, relative to the emitter. */
  private crackPoints(): { x: number; y: number }[] {
    const last = this.offsets.length - 1;
    return this.offsets.map((offset, i) => {
      const distance = (this.beamLength * i) / last;
      return {
        x: this.along.x * distance + this.across.x * offset,
        y: this.along.y * distance + this.across.y * offset,
      };
    });
  }

  private strokeLine(
    points: { x: number; y: number }[],
    width: number,
    color: number,
    alpha: number,
  ) {
    const g = this.graphics;
    g.lineStyle(width * this.mapScale, color, alpha);
    g.beginPath();
    g.moveTo(points[0].x, points[0].y);
    for (const point of points.slice(1)) g.lineTo(point.x, point.y);
    g.strokePath();
  }
}
