import type * as Phaser from "phaser";

import { BOSS } from "../objects/BossConfig";
import { BossSparks } from "./BossSparks";

const MAP_SCALE = 6;
const { SPARKS } = BOSS;
const TINTS = [0x111111, 0x222222];

/** What the processor gets: a particle after its move. */
interface FakeParticle {
  x: number;
  y: number;
  velocityX: number;
  velocityY: number;
}

interface FakeProcessor {
  update(particle: FakeParticle, delta: number, step: number): void;
}

function fakeEmitter() {
  const emitter = {
    processors: [] as FakeProcessor[],
    setDepth: jest.fn(() => emitter),
    addParticleProcessor: jest.fn((processor: FakeProcessor) => {
      emitter.processors.push(processor);
      return processor;
    }),
    explode: jest.fn(),
    destroy: jest.fn(),
  };
  return emitter;
}

function setup({ textureExists = false } = {}) {
  const emitters: ReturnType<typeof fakeEmitter>[] = [];
  const graphics = {
    fillStyle: jest.fn(),
    fillRect: jest.fn(),
    generateTexture: jest.fn(),
    destroy: jest.fn(),
  };
  const scene = {
    textures: { exists: jest.fn(() => textureExists) },
    add: {
      graphics: jest.fn(() => graphics),
      particles: jest.fn(() => {
        const emitter = fakeEmitter();
        emitters.push(emitter);
        return emitter;
      }),
    },
  };
  // A wall from x = 100 on.
  const terrain = {
    isSolid: (x: number) => x >= 100,
    isPlatform: () => false,
  };
  const sparks = new BossSparks(
    scene as unknown as Phaser.Scene,
    terrain,
    MAP_SCALE,
    TINTS,
  );
  return { sparks, scene, graphics, emitters };
}

describe("BossSparks", () => {
  it("makes no emitter before the first burst", () => {
    const { scene } = setup();
    expect(scene.add.particles).not.toHaveBeenCalled();
  });

  it("makes the emitter at 0, 0 in its tints on the first burst and throws the sparks from the spot", () => {
    const { sparks, scene, emitters } = setup();
    sparks.burst(300, 400);

    expect(scene.add.particles).toHaveBeenCalledTimes(1);
    expect(scene.add.particles).toHaveBeenCalledWith(
      0,
      0,
      SPARKS.TEXTURE,
      expect.objectContaining({
        emitting: false,
        speed: {
          min: SPARKS.SPEED.min * MAP_SCALE,
          max: SPARKS.SPEED.max * MAP_SCALE,
        },
        gravityY: SPARKS.GRAVITY * MAP_SCALE,
        scale: SPARKS.SIZE * BOSS.SCALE,
        tint: TINTS,
      }),
    );
    const [emitter] = emitters;
    expect(emitter.setDepth).toHaveBeenCalledWith(BOSS.PROJECTILE.DEPTH);
    expect(emitter.processors).toHaveLength(1);
    expect(emitter.explode).toHaveBeenCalledWith(SPARKS.COUNT, 300, 400);
  });

  it("reuses the emitter for the next bursts", () => {
    const { sparks, scene, emitters } = setup();
    sparks.burst(300, 400);
    sparks.burst(10, 20);
    expect(scene.add.particles).toHaveBeenCalledTimes(1);
    expect(emitters[0].explode).toHaveBeenLastCalledWith(SPARKS.COUNT, 10, 20);
  });

  it("makes the spark texture only when it is missing", () => {
    const missing = setup();
    missing.sparks.burst(0, 0);
    expect(missing.graphics.generateTexture).toHaveBeenCalledWith(
      SPARKS.TEXTURE,
      1,
      1,
    );
    expect(missing.graphics.destroy).toHaveBeenCalled();

    const there = setup({ textureExists: true });
    there.sparks.burst(0, 0);
    expect(there.scene.add.graphics).not.toHaveBeenCalled();
  });

  it("bounces a spark off the map's tiles", () => {
    const { sparks, emitters } = setup();
    sparks.burst(0, 0);
    const [processor] = emitters[0].processors;
    // From x 95 to x 105, into the wall, in a 0.1 s step.
    const particle = { x: 105, y: 50, velocityX: 100, velocityY: 0 };
    processor.update(particle, 100, 0.1);
    expect(particle.x).toBeCloseTo(95);
    expect(particle.velocityX).toBeCloseTo(-100 * SPARKS.BOUNCE);
  });

  it("lets go of the emitter on destroy, made or not", () => {
    const unused = setup();
    expect(() => unused.sparks.destroy()).not.toThrow();

    const { sparks, emitters } = setup();
    sparks.burst(0, 0);
    sparks.destroy();
    expect(emitters[0].destroy).toHaveBeenCalledTimes(1);
  });
});
