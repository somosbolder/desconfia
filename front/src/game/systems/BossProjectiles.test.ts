import * as Phaser from "phaser";

import { BOSS } from "../objects/BossConfig";
import { BossProjectiles } from "./BossProjectiles";
import type { Box } from "./laser";

const MAP_SCALE = 6;
const BURST = "boss_projectile_destroy_anim";
/** World px a drill flies in a second. */
const SPEED = BOSS.PROJECTILE.SPEED * MAP_SCALE;
/** The longest move between two checks, in world px. */
const STEP = BOSS.PROJECTILE.STEP * MAP_SCALE;
/** The drill's art at the boss's scale, 17x22. */
const WIDTH = 51;
const LENGTH = 66;
/** The boss's art, from which the drills leave. */
const BOX: Box = { left: 0, right: 100, top: 0, bottom: 60 };
/** Where Marli stands, away from every drill. */
const FAR: Box = { left: 9000, right: 9020, top: 9000, bottom: 9080 };
/** Indexes of a volley, clockwise from up. */
const UP = 0;
const NORTHEAST = 1;
const RIGHT = 2;

/** A drill, chainable. */
function fakeSprite(x: number, y: number) {
  const listeners = new Map<string, () => void>();
  const sprite = {
    x,
    y,
    displayWidth: WIDTH,
    displayHeight: LENGTH,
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
      sprite: (x: number, y: number) => {
        const sprite = fakeSprite(x, y);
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
  const drills = new BossProjectiles(
    scene as unknown as Phaser.Scene,
    hooks,
    MAP_SCALE,
    BURST,
  );
  return { drills, sprites, hooks, state };
}

describe("BossProjectiles", () => {
  it("throws a drill each of eight ways from the edges of the box, turned toward its way", () => {
    const { drills, sprites } = setup();
    drills.throwVolley(BOX);
    expect(sprites).toHaveLength(8);
    expect(sprites[UP]).toMatchObject({ x: 50, y: 0, rotation: 0 });
    expect(sprites[RIGHT]).toMatchObject({ x: 100, y: 30 });
    expect(sprites[RIGHT].rotation).toBeCloseTo(Math.PI / 2);
  });

  it("flies straight at its speed through what is neither a wall nor Marli", () => {
    const { drills, sprites } = setup();
    drills.throwVolley(BOX);
    drills.update(500);
    const flown = SPEED / 2;
    expect(sprites[UP].x).toBeCloseTo(50);
    expect(sprites[UP].y).toBeCloseTo(-flown);
    expect(sprites[NORTHEAST].x).toBeCloseTo(100 + flown * Math.SQRT1_2);
    expect(sprites[NORTHEAST].y).toBeCloseTo(-flown * Math.SQRT1_2);
    for (const sprite of sprites) expect(sprite.play).not.toHaveBeenCalled();
  });

  it("bursts where its tip meets a wall, and stays there", () => {
    const { drills, sprites, state } = setup();
    // A ceiling above y = -200.
    state.solid = (_x, y) => y < -200;
    drills.throwVolley(BOX);
    drills.update(1000);

    const up = sprites[UP];
    expect(up.play).toHaveBeenCalledWith(BURST);
    const tip = up.y - LENGTH / 2;
    expect(tip).toBeLessThan(-200);
    expect(tip).toBeGreaterThanOrEqual(-200 - STEP);
    const y = up.y;
    drills.update(1000);
    expect(up.y).toBe(y);
  });

  it("does not cross a one-tile wall in a long frame", () => {
    const { drills, sprites, state } = setup();
    const tile = 16 * MAP_SCALE;
    state.solid = (_x, y) => y >= -500 && y < -500 + tile;
    drills.throwVolley(BOX);
    drills.update(5000);
    expect(sprites[UP].play).toHaveBeenCalledWith(BURST);
    expect(sprites[UP].y).toBeGreaterThan(-500);
  });

  it("bursts on Marli and tells the boss once", () => {
    const { drills, sprites, hooks, state } = setup();
    // She stands in the way of the drill thrown right.
    state.body = { left: 300, right: 340, top: 0, bottom: 60 };
    drills.throwVolley(BOX);
    drills.update(1000);
    expect(hooks.onPlayerHit).toHaveBeenCalledTimes(1);
    expect(sprites[RIGHT].play).toHaveBeenCalledWith(BURST);
    expect(sprites[RIGHT].x).toBeLessThan(300);

    drills.update(1000);
    expect(hooks.onPlayerHit).toHaveBeenCalledTimes(1);
  });

  it("goes once its burst ends", () => {
    const { drills, sprites, state } = setup();
    state.solid = () => true;
    drills.throwVolley(BOX);
    drills.update(16);
    const [first] = sprites;
    expect(first.play).toHaveBeenCalledWith(BURST);
    expect(first.destroy).not.toHaveBeenCalled();

    first.emit(Phaser.Animations.Events.ANIMATION_COMPLETE_KEY + BURST);
    expect(first.destroy).toHaveBeenCalledTimes(1);
  });

  it("goes at once without the burst's art", () => {
    const { drills, sprites, state } = setup({ animated: false });
    state.solid = () => true;
    drills.throwVolley(BOX);
    drills.update(16);
    for (const sprite of sprites) {
      expect(sprite.play).not.toHaveBeenCalled();
      expect(sprite.destroy).toHaveBeenCalledTimes(1);
    }
  });

  it("is gone without a burst after its longest flight", () => {
    const { drills, sprites } = setup();
    drills.throwVolley(BOX);
    drills.update(BOSS.PROJECTILE.MAX_FLIGHT_MS);
    expect(sprites[UP].destroy).not.toHaveBeenCalled();

    drills.update(1);
    for (const sprite of sprites) {
      expect(sprite.destroy).toHaveBeenCalledTimes(1);
      expect(sprite.play).not.toHaveBeenCalled();
    }
  });

  it("bursts every drill in flight where it is", () => {
    const { drills, sprites } = setup();
    drills.throwVolley(BOX);
    drills.burstAll();
    for (const sprite of sprites)
      expect(sprite.play).toHaveBeenCalledWith(BURST);
    drills.update(1000);
    expect(sprites[UP].y).toBe(0);
  });

  it("lets go of the drills in flight and of the bursting ones on destroy", () => {
    const { drills, sprites, state } = setup();
    state.body = { left: 300, right: 340, top: 0, bottom: 60 };
    drills.throwVolley(BOX);
    drills.update(1000);
    expect(sprites[RIGHT].play).toHaveBeenCalledWith(BURST);

    drills.destroy();
    for (const sprite of sprites) {
      expect(sprite.destroy).toHaveBeenCalledTimes(1);
    }
  });
});
