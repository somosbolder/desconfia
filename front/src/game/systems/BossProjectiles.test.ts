import * as Phaser from "phaser";

import { BOSS } from "../objects/BossConfig";
import { BossProjectiles } from "./BossProjectiles";
import type { Box } from "./laser";
import type { OrbSparks } from "./OrbSparks";

const MAP_SCALE = 6;
const BURST = "boss_projectile_destroy_anim";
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
  const listeners = new Map<string, () => void>();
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
    play: jest.fn(() => sprite),
    once: (event: string, fn: () => void) => {
      listeners.set(event, fn);
      return sprite;
    },
    /** An event of Phaser's, as when the burst ends. */
    emit: (event: string) => {
      const fn = listeners.get(event);
      listeners.delete(event);
      fn?.();
    },
    destroy: jest.fn(),
  };
  return sprite;
}

function setup({ animated = true } = {}) {
  const sprites: ReturnType<typeof fakeSprite>[] = [];
  const scene = {
    add: {
      sprite: (x: number, y: number, texture: string) => {
        const sprite = fakeSprite(x, y, texture);
        sprites.push(sprite);
        return sprite;
      },
    },
    anims: { exists: (key: string) => animated && key === BURST },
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
  const sparks = { burst: jest.fn(), destroy: jest.fn() };
  const projectiles = new BossProjectiles(
    scene as unknown as Phaser.Scene,
    hooks,
    MAP_SCALE,
    BURST,
    sparks as unknown as OrbSparks,
  );
  return { projectiles, sprites, hooks, state, sparks };
}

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
    const { projectiles, sprites } = setup();
    projectiles.throwVolley(BOX);
    projectiles.update(500);
    const flown = SPEED / 2;
    expect(sprites[UP].x).toBeCloseTo(50);
    expect(sprites[UP].y).toBeCloseTo(-flown);
    expect(sprites[NORTHEAST].x).toBeCloseTo(100 + flown * Math.SQRT1_2);
    expect(sprites[NORTHEAST].y).toBeCloseTo(-flown * Math.SQRT1_2);
    for (const sprite of sprites) expect(sprite.play).not.toHaveBeenCalled();
  });

  it("bursts where its tip meets a wall, and stays there", () => {
    const { projectiles, sprites, state } = setup();
    // A ceiling above y = -200.
    state.solid = (_x, y) => y < -200;
    projectiles.throwVolley(BOX);
    projectiles.update(1000);

    const up = sprites[UP];
    expect(up.play).toHaveBeenCalledWith(BURST);
    const tip = up.y - LENGTH / 2;
    expect(tip).toBeLessThan(-200);
    expect(tip).toBeGreaterThanOrEqual(-200 - STEP);
    const y = up.y;
    projectiles.update(1000);
    expect(up.y).toBe(y);
  });

  it("does not cross a one-tile wall in a long frame", () => {
    const { projectiles, sprites, state } = setup();
    const tile = 16 * MAP_SCALE;
    state.solid = (_x, y) => y >= -500 && y < -500 + tile;
    projectiles.throwVolley(BOX);
    projectiles.update(5000);
    expect(sprites[UP].play).toHaveBeenCalledWith(BURST);
    expect(sprites[UP].y).toBeGreaterThan(-500);
  });

  it("bursts on Marli and tells the boss once", () => {
    const { projectiles, sprites, hooks, state } = setup();
    // She stands in the way of the drill thrown right.
    state.body = { left: 300, right: 340, top: 0, bottom: 60 };
    projectiles.throwVolley(BOX);
    projectiles.update(1000);
    expect(hooks.onPlayerHit).toHaveBeenCalledTimes(1);
    expect(sprites[RIGHT].play).toHaveBeenCalledWith(BURST);
    expect(sprites[RIGHT].x).toBeLessThan(300);

    projectiles.update(1000);
    expect(hooks.onPlayerHit).toHaveBeenCalledTimes(1);
  });

  it("goes once its burst ends", () => {
    const { projectiles, sprites, state } = setup();
    state.solid = () => true;
    projectiles.throwVolley(BOX);
    projectiles.update(16);
    const [first] = sprites;
    expect(first.play).toHaveBeenCalledWith(BURST);
    expect(first.destroy).not.toHaveBeenCalled();

    first.emit(Phaser.Animations.Events.ANIMATION_COMPLETE_KEY + BURST);
    expect(first.destroy).toHaveBeenCalledTimes(1);
  });

  it("goes at once without the burst's art", () => {
    const { projectiles, sprites, state } = setup({ animated: false });
    state.solid = () => true;
    projectiles.throwVolley(BOX);
    projectiles.update(16);
    for (const sprite of sprites) {
      expect(sprite.play).not.toHaveBeenCalled();
      expect(sprite.destroy).toHaveBeenCalledTimes(1);
    }
  });

  it("is gone without a burst after its longest flight", () => {
    const { projectiles, sprites } = setup();
    projectiles.throwVolley(BOX);
    projectiles.update(BOSS.PROJECTILE.MAX_FLIGHT_MS);
    expect(sprites[UP].destroy).not.toHaveBeenCalled();

    projectiles.update(1);
    for (const sprite of sprites) {
      expect(sprite.destroy).toHaveBeenCalledTimes(1);
      expect(sprite.play).not.toHaveBeenCalled();
    }
  });

  it("bursts every drill in flight where it is", () => {
    const { projectiles, sprites } = setup();
    projectiles.throwVolley(BOX);
    projectiles.burstAll();
    for (const sprite of sprites)
      expect(sprite.play).toHaveBeenCalledWith(BURST);
    projectiles.update(1000);
    expect(sprites[UP].y).toBe(0);
  });

  it("lets go of the drills in flight, of the bursting ones and of the sparks on destroy", () => {
    const { projectiles, sprites, state, sparks } = setup();
    state.body = { left: 300, right: 340, top: 0, bottom: 60 };
    projectiles.throwVolley(BOX);
    projectiles.update(1000);
    expect(sprites[RIGHT].play).toHaveBeenCalledWith(BURST);

    projectiles.destroy();
    for (const sprite of sprites) {
      expect(sprite.destroy).toHaveBeenCalledTimes(1);
    }
    expect(sparks.destroy).toHaveBeenCalledTimes(1);
  });
});

describe("BossProjectiles orb", () => {
  /** Marli to the right of the orb's start, on its height. */
  const RIGHT_OF_START: Box = { left: 900, right: 940, top: -40, bottom: 40 };

  it("throws one orb from the spot toward the middle of Marli's body", () => {
    const { projectiles, sprites, state, sparks } = setup();
    // Her middle is at 300, 400: three by four from the start.
    state.body = { left: 280, right: 320, top: 360, bottom: 440 };
    projectiles.throwOrb({ x: 0, y: 0 });
    expect(sprites).toHaveLength(1);
    const [orb] = sprites;
    expect(orb).toMatchObject({ x: 0, y: 0, rotation: 0 });

    projectiles.update(500);
    const flown = ORB_SPEED / 2;
    expect(orb.x).toBeCloseTo(flown * 0.6);
    expect(orb.y).toBeCloseTo(flown * 0.8);
    expect(sparks.burst).not.toHaveBeenCalled();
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

  it("breaks into sparks where its front meets a wall, and goes at once", () => {
    const { projectiles, sprites, state, sparks } = setup();
    state.body = RIGHT_OF_START;
    state.solid = (x) => x >= 300;
    projectiles.throwOrb({ x: 0, y: 0 });
    projectiles.update(1000);

    const [orb] = sprites;
    const front = orb.x + ORB_WIDTH / 2;
    expect(front).toBeGreaterThanOrEqual(300);
    expect(front).toBeLessThan(300 + STEP);
    expect(sparks.burst).toHaveBeenCalledTimes(1);
    expect(sparks.burst).toHaveBeenCalledWith(orb.x, orb.y);
    expect(orb.destroy).toHaveBeenCalledTimes(1);
    expect(orb.play).not.toHaveBeenCalled();

    projectiles.update(1000);
    expect(sparks.burst).toHaveBeenCalledTimes(1);
  });

  it("breaks into sparks on Marli and tells the boss once", () => {
    const { projectiles, sprites, hooks, state, sparks } = setup();
    state.body = { left: 300, right: 340, top: -40, bottom: 40 };
    projectiles.throwOrb({ x: 0, y: 0 });
    projectiles.update(1000);
    expect(hooks.onPlayerHit).toHaveBeenCalledTimes(1);
    expect(sparks.burst).toHaveBeenCalledTimes(1);
    expect(sprites[0].x).toBeLessThan(300);

    projectiles.update(1000);
    expect(hooks.onPlayerHit).toHaveBeenCalledTimes(1);
  });

  it("is gone without sparks after its longest flight", () => {
    const { projectiles, sprites, sparks } = setup();
    projectiles.throwOrb({ x: 0, y: 0 });
    projectiles.update(BOSS.PROJECTILE.MAX_FLIGHT_MS);
    expect(sprites[0].destroy).not.toHaveBeenCalled();

    projectiles.update(1);
    expect(sprites[0].destroy).toHaveBeenCalledTimes(1);
    expect(sparks.burst).not.toHaveBeenCalled();
  });

  it("breaks every orb in flight into sparks where it is", () => {
    const { projectiles, sprites, state, sparks } = setup();
    state.body = RIGHT_OF_START;
    projectiles.throwOrb({ x: 10, y: 20 });
    projectiles.burstAll();
    expect(sparks.burst).toHaveBeenCalledWith(10, 20);
    expect(sprites[0].destroy).toHaveBeenCalledTimes(1);
  });
});
