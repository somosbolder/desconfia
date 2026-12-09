import type * as Phaser from "phaser";

import { AudioManager } from "../audio";
import { BOSS } from "../objects/BossConfig";
import { BossProjectiles, type ProjectileSparks } from "./BossProjectiles";
import type { Box } from "./laser";

jest.mock("../audio", () => ({
  AudioManager: { playSfx: jest.fn() },
}));

const IMPACT_SOUND = BOSS.PROJECTILE.IMPACT_SOUND;
const MAP_SCALE = 6;
/** World px a drill flies in a second. */
const SPEED = BOSS.PROJECTILE.SPEED * MAP_SCALE;
/** The longest move between two checks, in world px. */
const STEP = BOSS.PROJECTILE.STEP * MAP_SCALE;
/** The drill's art at the boss's scale, 17x22. */
const WIDTH = 51;
const LENGTH = 66;
/** World px an orb flies in a second. */
const ORB_SPEED = BOSS.ORB.SPEED * MAP_SCALE;
/** The orb's art at the boss's scale, 18x19. */
const ORB_WIDTH = 54;
const ORB_HEIGHT = 57;
/** The boss's art, from which the drills leave. */
const BOX: Box = { left: 0, right: 100, top: 0, bottom: 60 };
/** Where Marli stands, away from every drill. */
const FAR: Box = { left: 9000, right: 9020, top: 9000, bottom: 9080 };
/** Indexes of a volley, clockwise from up. */
const UP = 0;
const NORTHEAST = 1;
const RIGHT = 2;

/** A drill or an orb, chainable, the size of its art. */
function fakeSprite(x: number, y: number, texture: string) {
  const orb = texture === BOSS.ORB.TEXTURE.key;
  const sprite = {
    x,
    y,
    displayWidth: orb ? ORB_WIDTH : WIDTH,
    displayHeight: orb ? ORB_HEIGHT : LENGTH,
    rotation: 0,
    setScale: () => sprite,
    setDepth: () => sprite,
    setRotation: (rotation: number) => {
      sprite.rotation = rotation;
      return sprite;
    },
    setPosition: (nx: number, ny: number) => {
      sprite.x = nx;
      sprite.y = ny;
      return sprite;
    },
    destroy: jest.fn(),
  };
  return sprite;
}

function fakeSparks() {
  return { burst: jest.fn(), destroy: jest.fn() };
}

function setup() {
  const sprites: ReturnType<typeof fakeSprite>[] = [];
  const scene = {
    add: {
      sprite: (x: number, y: number, texture: string) => {
        const sprite = fakeSprite(x, y, texture);
        sprites.push(sprite);
        return sprite;
      },
    },
  };
  const state = {
    body: FAR,
    solid: (_x: number, _y: number) => false,
  };
  const hooks = {
    isSolid: (x: number, y: number) => state.solid(x, y),
    playerBody: () => state.body,
    onPlayerHit: jest.fn(),
  };
  const sparks = { drill: fakeSparks(), orb: fakeSparks() };
  const projectiles = new BossProjectiles(
    scene as unknown as Phaser.Scene,
    hooks,
    MAP_SCALE,
    sparks as unknown as ProjectileSparks,
  );
  return { projectiles, sprites, hooks, state, sparks };
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe("BossProjectiles", () => {
  it("throws a drill each of eight ways from the edges of the box, turned toward its way", () => {
    const { projectiles, sprites } = setup();
    projectiles.throwVolley(BOX);
    expect(sprites).toHaveLength(8);
    expect(sprites[UP]).toMatchObject({ x: 50, y: 0, rotation: 0 });
    expect(sprites[RIGHT]).toMatchObject({ x: 100, y: 30 });
    expect(sprites[RIGHT].rotation).toBeCloseTo(Math.PI / 2);
  });

  it("flies straight at its speed through what is neither a wall nor Marli", () => {
    const { projectiles, sprites, sparks } = setup();
    projectiles.throwVolley(BOX);
    projectiles.update(500);
    const flown = SPEED / 2;
    expect(sprites[UP].x).toBeCloseTo(50);
    expect(sprites[UP].y).toBeCloseTo(-flown);
    expect(sprites[NORTHEAST].x).toBeCloseTo(100 + flown * Math.SQRT1_2);
    expect(sprites[NORTHEAST].y).toBeCloseTo(-flown * Math.SQRT1_2);
    expect(sparks.drill.burst).not.toHaveBeenCalled();
  });

  it("breaks into drill sparks where its tip meets a wall, and goes at once", () => {
    const { projectiles, sprites, state, sparks } = setup();
    // A ceiling above y = -200.
    state.solid = (_x, y) => y < -200;
    projectiles.throwVolley(BOX);
    projectiles.update(1000);

    const up = sprites[UP];
    const tip = up.y - LENGTH / 2;
    expect(tip).toBeLessThan(-200);
    expect(tip).toBeGreaterThanOrEqual(-200 - STEP);
    expect(sparks.drill.burst).toHaveBeenCalledWith(up.x, up.y);
    expect(sparks.orb.burst).not.toHaveBeenCalled();
    expect(up.destroy).toHaveBeenCalledTimes(1);
    // One impact for each drill the ceiling has stopped.
    expect(AudioManager.playSfx).toHaveBeenCalledTimes(
      sparks.drill.burst.mock.calls.length,
    );
    expect(AudioManager.playSfx).toHaveBeenCalledWith(IMPACT_SOUND);

    const y = up.y;
    projectiles.update(1000);
    expect(up.y).toBe(y);
  });

  it("does not cross a one-tile wall in a long frame", () => {
    const { projectiles, sprites, state, sparks } = setup();
    const tile = 16 * MAP_SCALE;
    state.solid = (_x, y) => y >= -500 && y < -500 + tile;
    projectiles.throwVolley(BOX);
    projectiles.update(5000);
    expect(sprites[UP].destroy).toHaveBeenCalledTimes(1);
    expect(sprites[UP].y).toBeGreaterThan(-500);
    expect(sparks.drill.burst).toHaveBeenCalledWith(
      sprites[UP].x,
      sprites[UP].y,
    );
  });

  it("breaks into sparks on Marli and tells the boss once", () => {
    const { projectiles, sprites, hooks, state, sparks } = setup();
    // She stands in the way of the drill thrown right.
    state.body = { left: 300, right: 340, top: 0, bottom: 60 };
    projectiles.throwVolley(BOX);
    projectiles.update(1000);
    expect(hooks.onPlayerHit).toHaveBeenCalledTimes(1);
    expect(sparks.drill.burst).toHaveBeenCalledWith(
      sprites[RIGHT].x,
      sprites[RIGHT].y,
    );
    expect(sprites[RIGHT].x).toBeLessThan(300);
    expect(AudioManager.playSfx).toHaveBeenCalledWith(IMPACT_SOUND);

    projectiles.update(1000);
    expect(hooks.onPlayerHit).toHaveBeenCalledTimes(1);
  });

  it("is gone without sparks after its longest flight", () => {
    const { projectiles, sprites, sparks } = setup();
    projectiles.throwVolley(BOX);
    projectiles.update(BOSS.PROJECTILE.MAX_FLIGHT_MS);
    expect(sprites[UP].destroy).not.toHaveBeenCalled();

    projectiles.update(1);
    for (const sprite of sprites) {
      expect(sprite.destroy).toHaveBeenCalledTimes(1);
    }
    expect(sparks.drill.burst).not.toHaveBeenCalled();
  });

  it("breaks every drill in flight into sparks where it is", () => {
    const { projectiles, sprites, sparks } = setup();
    projectiles.throwVolley(BOX);
    projectiles.burstAll();
    expect(sparks.drill.burst).toHaveBeenCalledTimes(8);
    // Eight impacts at once would drown the end of the fight.
    expect(AudioManager.playSfx).not.toHaveBeenCalled();
    for (const sprite of sprites) {
      expect(sparks.drill.burst).toHaveBeenCalledWith(sprite.x, sprite.y);
      expect(sprite.destroy).toHaveBeenCalledTimes(1);
    }
    projectiles.update(1000);
    expect(sprites[UP].y).toBe(0);
  });

  it("lets go of the drills in flight and of both sparks on destroy", () => {
    const { projectiles, sprites, sparks } = setup();
    projectiles.throwVolley(BOX);
    projectiles.update(100);

    projectiles.destroy();
    for (const sprite of sprites) {
      expect(sprite.destroy).toHaveBeenCalledTimes(1);
    }
    expect(sparks.drill.destroy).toHaveBeenCalledTimes(1);
    expect(sparks.orb.destroy).toHaveBeenCalledTimes(1);
  });
});

describe("BossProjectiles orb", () => {
  /** Marli to the right of the orb's start, on its height. */
  const RIGHT_OF_START: Box = { left: 900, right: 940, top: -40, bottom: 40 };

  it("flies twice as fast as a drill", () => {
    expect(ORB_SPEED).toBe(SPEED * 2);
  });

  it("throws one orb from the spot toward the middle of Marli's body", () => {
    const { projectiles, sprites, state, sparks } = setup();
    // Her middle is at 300, 400: three by four from the start.
    state.body = { left: 280, right: 320, top: 360, bottom: 440 };
    projectiles.throwOrb({ x: 0, y: 0 });
    expect(sprites).toHaveLength(1);
    const [orb] = sprites;
    expect(orb).toMatchObject({ x: 0, y: 0, rotation: 0 });

    // Not yet at her: she is 500 px away.
    projectiles.update(250);
    const flown = ORB_SPEED / 4;
    expect(orb.x).toBeCloseTo(flown * 0.6);
    expect(orb.y).toBeCloseTo(flown * 0.8);
    expect(sparks.orb.burst).not.toHaveBeenCalled();
    expect(orb.destroy).not.toHaveBeenCalled();
  });

  it("aims at Marli as she is when it is thrown", () => {
    const { projectiles, sprites, state } = setup();
    state.body = RIGHT_OF_START;
    projectiles.throwOrb({ x: 0, y: 0 });
    // She moves away after the throw.
    state.body = FAR;
    projectiles.update(100);
    expect(sprites[0].x).toBeCloseTo(ORB_SPEED / 10);
    expect(sprites[0].y).toBeCloseTo(0);
  });

  it("breaks into orb sparks where its front meets a wall, and goes at once", () => {
    const { projectiles, sprites, state, sparks } = setup();
    state.body = RIGHT_OF_START;
    state.solid = (x) => x >= 300;
    projectiles.throwOrb({ x: 0, y: 0 });
    projectiles.update(1000);

    const [orb] = sprites;
    const front = orb.x + ORB_WIDTH / 2;
    expect(front).toBeGreaterThanOrEqual(300);
    expect(front).toBeLessThan(300 + STEP);
    expect(sparks.orb.burst).toHaveBeenCalledTimes(1);
    expect(sparks.orb.burst).toHaveBeenCalledWith(orb.x, orb.y);
    expect(sparks.drill.burst).not.toHaveBeenCalled();
    expect(orb.destroy).toHaveBeenCalledTimes(1);
    expect(AudioManager.playSfx).toHaveBeenCalledTimes(1);
    expect(AudioManager.playSfx).toHaveBeenCalledWith(BOSS.ORB.IMPACT_SOUND);

    projectiles.update(1000);
    expect(sparks.orb.burst).toHaveBeenCalledTimes(1);
  });

  it("breaks into sparks on Marli and tells the boss once", () => {
    const { projectiles, sprites, hooks, state, sparks } = setup();
    state.body = { left: 300, right: 340, top: -40, bottom: 40 };
    projectiles.throwOrb({ x: 0, y: 0 });
    projectiles.update(1000);
    expect(hooks.onPlayerHit).toHaveBeenCalledTimes(1);
    expect(sparks.orb.burst).toHaveBeenCalledTimes(1);
    expect(sprites[0].x).toBeLessThan(300);
    expect(AudioManager.playSfx).toHaveBeenCalledWith(BOSS.ORB.IMPACT_SOUND);

    projectiles.update(1000);
    expect(hooks.onPlayerHit).toHaveBeenCalledTimes(1);
  });

  it("is gone without sparks after its longest flight", () => {
    const { projectiles, sprites, state, sparks } = setup();
    state.body = RIGHT_OF_START;
    projectiles.throwOrb({ x: 0, y: 0 });
    // She steps off its line, so it meets nothing.
    state.body = FAR;
    projectiles.update(BOSS.PROJECTILE.MAX_FLIGHT_MS);
    expect(sprites[0].destroy).not.toHaveBeenCalled();

    projectiles.update(1);
    expect(sprites[0].destroy).toHaveBeenCalledTimes(1);
    expect(sparks.orb.burst).not.toHaveBeenCalled();
  });

  it("breaks every orb in flight into sparks where it is", () => {
    const { projectiles, sprites, state, sparks } = setup();
    state.body = RIGHT_OF_START;
    projectiles.throwOrb({ x: 10, y: 20 });
    projectiles.burstAll();
    expect(sparks.orb.burst).toHaveBeenCalledWith(10, 20);
    expect(AudioManager.playSfx).not.toHaveBeenCalled();
    expect(sprites[0].destroy).toHaveBeenCalledTimes(1);
  });
});
