import * as Phaser from "phaser";

import { useGameUIStore } from "../../ui/state/game-ui-store";
import { AudioManager } from "../audio";
import { GameEvents } from "../constants/GameEvents";
import { BOSS } from "../objects/BossConfig";
import type { Laser } from "../objects/Laser";
import type { Player } from "../objects/Player";
import { type BossSetup, BossSystem, type BossSystemHooks } from "./BossSystem";
import type { Box } from "./laser";

jest.mock("../audio", () => ({
  AudioManager: { playSfx: jest.fn() },
}));

const FLAP = `${BOSS.SHEET.key}_anim`;
const MULTI = `${BOSS.MULTI_ATTACK.SHEET.key}_anim`;
const AIM = `${BOSS.AIM_ATTACK.SHEET.key}_anim`;
const HIT = `${BOSS.HIT.SHEET.key}_anim`;
const DRILL_TINTS = BOSS.PROJECTILE.SPARK_TINTS;
const ORB_TINTS = BOSS.ORB.SPARK_TINTS;
const MISSION = "fase_2_andar_4";
const MAP_SCALE = 6;
const RESPAWN = { x: 3576, y: 1224 };
/** Across the whole path of the boss, so any shot hits it. */
const BEAM_ACROSS: Box = { left: -5000, right: 5000, top: -10, bottom: 10 };
/** Away from the path of the boss, so no shot hits it. */
const BEAM_AWAY: Box = { left: -5000, right: 5000, top: 900, bottom: 910 };

type Listener = (...args: never[]) => void;

/** A chainable game object, with the size the boss, switches and shots need. */
function fakeObject(x: number, y: number, texture: string) {
  const listeners: { event: string; fn: Listener; once: boolean }[] = [];
  const obj = {
    x,
    y,
    texture,
    visible: true,
    displayWidth: 100,
    displayHeight: 60,
    rotation: 0,
    tinted: false,
    frame: 0 as number | string,
    setOrigin: () => obj,
    setScale: () => obj,
    setDepth: () => obj,
    setAlpha: () => obj,
    setRotation: (rotation: number) => {
      obj.rotation = rotation;
      return obj;
    },
    on: (event: string, fn: Listener, ctx?: unknown) => {
      listeners.push({ event, fn: fn.bind(ctx), once: false });
      return obj;
    },
    once: (event: string, fn: Listener, ctx?: unknown) => {
      listeners.push({ event, fn: fn.bind(ctx), once: true });
      return obj;
    },
    /** An event of Phaser's on the object, as when a frame shows. */
    emit: (event: string, ...args: unknown[]) => {
      for (const listener of listeners.filter((l) => l.event === event)) {
        if (listener.once) listeners.splice(listeners.indexOf(listener), 1);
        (listener.fn as (...a: unknown[]) => void)(...args);
      }
    },
    chain: jest.fn(() => obj),
    setVisible: (visible: boolean) => {
      obj.visible = visible;
      return obj;
    },
    setPosition: (nx: number, ny: number) => {
      obj.x = nx;
      obj.y = ny;
      return obj;
    },
    setTint: jest.fn(() => {
      obj.tinted = true;
      return obj;
    }),
    clearTint: jest.fn(() => {
      obj.tinted = false;
      return obj;
    }),
    setFrame: jest.fn((frame: number | string) => {
      obj.frame = frame;
      return obj;
    }),
    play: jest.fn(() => obj),
    stop: jest.fn(() => obj),
    destroy: jest.fn(),
  };
  return obj;
}

/** The emitter of the sparks in `tint`, of the drills or of the orb. */
function fakeEmitter(tint: readonly number[]) {
  const emitter = {
    tint,
    setDepth: () => emitter,
    addParticleProcessor: jest.fn(),
    explode: jest.fn(),
    destroy: jest.fn(),
  };
  return emitter;
}

function fakeScene() {
  const handlers: { event: string; fn: (...args: never[]) => void }[] = [];
  const tweens: { delay?: number; onComplete: () => void }[] = [];
  const sprites: ReturnType<typeof fakeObject>[] = [];
  const emitters: ReturnType<typeof fakeEmitter>[] = [];
  const camera = { shake: jest.fn() };
  const animKeys = new Set<string>();
  const scene = {
    add: {
      sprite: (x: number, y: number, texture: string) => {
        const sprite = fakeObject(x, y, texture);
        sprites.push(sprite);
        return sprite;
      },
      particles: (
        _x: number,
        _y: number,
        _texture: string,
        config: { tint: number[] },
      ) => {
        const emitter = fakeEmitter(config.tint);
        emitters.push(emitter);
        return emitter;
      },
    },
    textures: { exists: () => true },
    anims: {
      exists: (key: string) => animKeys.has(key),
      create: jest.fn((config: { key: string }) => {
        animKeys.add(config.key);
      }),
      generateFrameNumbers: () => [],
    },
    events: {
      on: (event: string, fn: (...args: never[]) => void, ctx: unknown) =>
        handlers.push({ event, fn: fn.bind(ctx) }),
      off: (event: string) => {
        for (let i = handlers.length - 1; i >= 0; i--) {
          if (handlers[i].event === event) handlers.splice(i, 1);
        }
      },
    },
    tweens: {
      add: (config: { delay?: number; onComplete: () => void }) =>
        tweens.push(config),
    },
    cameras: { main: camera },
  };
  const emit = (event: string, ...args: unknown[]) => {
    for (const handler of handlers.filter((h) => h.event === event)) {
      (handler.fn as (...a: unknown[]) => void)(...args);
    }
  };
  return { scene, emit, tweens, sprites, emitters, camera, handlers, animKeys };
}

function fakeLaser(laserId: string) {
  return {
    laserId,
    phase: "off",
    beam: BEAM_AWAY,
    holdOff: jest.fn(),
    fire: jest.fn(),
  };
}

function fakePlayer() {
  return {
    body: { left: 9000, right: 9020, top: 9000, bottom: 9080 },
  };
}

function setup(solved = false) {
  const world = fakeScene();
  const lasers = [fakeLaser("LZ_8"), fakeLaser("LZ_9")];
  const player = fakePlayer();
  let guideGone: (() => void) | null = null;
  const state = { solved, solid: (_x: number, _y: number) => false };
  const hooks: BossSystemHooks = {
    dismissGuide: jest.fn((done: () => void) => {
      guideGone = done;
    }),
    sendPlayerBack: jest.fn(),
    isSolid: (x, y) => state.solid(x, y),
    isPlatform: () => false,
    isFloorSolved: () => state.solved,
    onFightBegun: jest.fn(),
    onDefeated: jest.fn(),
  };
  const config: BossSetup = {
    missionId: MISSION,
    floor: 4,
    patterns: [
      {
        name: "BossPathPattern1",
        points: [
          { x: 0, y: 0 },
          { x: 3000, y: 0 },
        ],
      },
    ],
    switches: [
      {
        name: "SW_5",
        x: 900,
        y: 576,
        scale: 6,
        laser: lasers[0] as unknown as Laser,
      },
      {
        name: "SW_4",
        x: 3900,
        y: 576,
        scale: 6,
        laser: lasers[1] as unknown as Laser,
      },
    ],
    respawn: RESPAWN,
  };
  const system = new BossSystem(
    world.scene as unknown as Phaser.Scene,
    player as unknown as Player,
    config,
    hooks,
    MAP_SCALE,
  );
  const [boss, sw5, , sw4] = world.sprites;
  const guideLeaves = () => guideGone?.();
  // Every sprite made after the boss and its switches is a drill or an orb.
  const before = world.sprites.length;
  const thrown = () => world.sprites.slice(before);
  return {
    ...world,
    system,
    lasers,
    player,
    hooks,
    state,
    boss,
    sw5,
    sw4,
    guideLeaves,
    thrown,
  };
}

/** The emitter of the sparks in `tints`, once a burst made it. */
function sparksIn(world: ReturnType<typeof setup>, tints: readonly number[]) {
  return world.emitters.find((emitter) => emitter.tint.join() === tints.join());
}

/** The boss comes and the fight begins. */
function begin(world: ReturnType<typeof setup>) {
  world.emit(GameEvents.MISSION_ACCEPTED, MISSION);
  world.guideLeaves();
  world.tweens.shift()?.onComplete();
}

/** E at the switch at `x`, or false when none answers there. */
function press(world: ReturnType<typeof setup>, x: number): boolean {
  const run = world.system.findInteraction(x, 576);
  run?.();
  return run !== null;
}

/** Fires the unlocked switch with its beam across the boss, then ends it. */
function shoot(world: ReturnType<typeof setup>, index: number) {
  const laser = world.lasers[index];
  laser.beam = BEAM_ACROSS;
  press(world, index === 0 ? 900 : 3900);
  laser.phase = "on";
  world.system.update(16);
  laser.phase = "off";
  world.system.update(BOSS.LASER_ON_MS);
  laser.beam = BEAM_AWAY;
}

/** It moves until its attack starts, at the latest. */
function startAttack(world: ReturnType<typeof setup>) {
  world.system.update(BOSS.MULTI_ATTACK.MAX_DELAY_MS);
}

/**
 * A frame of the attack `key` shows, the multi attack unless told. The last
 * one throws its drills or its orb.
 */
function showAttackFrame(
  world: ReturnType<typeof setup>,
  isLast: boolean,
  key: string = MULTI,
) {
  world.boss.emit(
    Phaser.Animations.Events.ANIMATION_UPDATE,
    { key },
    { isLast },
  );
}

/** The multi attack throws, then the boss moves until the aimed one starts. */
function startAim(world: ReturnType<typeof setup>) {
  startAttack(world);
  showAttackFrame(world, true);
  startAttack(world);
}

describe("BossSystem", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useGameUIStore.getState().setBossHealth(null);
  });

  it("holds its lasers off and answers no switch before the mission", () => {
    const world = setup();
    for (const laser of world.lasers) {
      expect(laser.holdOff).toHaveBeenCalled();
    }
    expect(world.boss.visible).toBe(false);
    expect(press(world, 900)).toBe(false);
    expect(world.sw5.frame).toBe(BOSS.SWITCH.SPENT_FRAME);
    expect(world.sw4.frame).toBe(BOSS.SWITCH.SPENT_FRAME);
    expect(world.sw5.setTint).not.toHaveBeenCalled();
  });

  it("shows up once Sof-IA is gone, then the left switch answers", () => {
    const world = setup();
    world.emit(GameEvents.MISSION_ACCEPTED, MISSION);
    expect(world.hooks.dismissGuide).toHaveBeenCalledTimes(1);
    expect(world.boss.visible).toBe(false);

    world.guideLeaves();
    expect(world.boss.visible).toBe(true);
    expect(world.system.findInteraction(900, 576)).toBeNull();

    world.tweens.shift()?.onComplete();
    expect(useGameUIStore.getState().bossHealth).toEqual({
      remaining: BOSS.HEALTH,
      total: BOSS.HEALTH,
    });
    expect(world.system.findInteraction(3900, 576)).toBeNull();
    expect(world.system.findInteraction(900, 576)).not.toBeNull();
    expect(world.sw5.frame).toBe(BOSS.SWITCH.READY_FRAME);
    expect(world.sw4.frame).toBe(BOSS.SWITCH.SPENT_FRAME);
  });

  it("is engaged from Sof-IA leaving until its last hit", () => {
    const world = setup();
    expect(world.system.engaged).toBe(false);
    world.emit(GameEvents.MISSION_ACCEPTED, MISSION);
    expect(world.system.engaged).toBe(true);
    world.guideLeaves();
    world.tweens.shift()?.onComplete();
    for (let shot = 0; shot < BOSS.HEALTH; shot++) shoot(world, shot % 2);
    expect(world.system.engaged).toBe(false);
  });

  it("tells the scene once the fight begins, after it shows up", () => {
    const world = setup();
    world.emit(GameEvents.MISSION_ACCEPTED, MISSION);
    world.guideLeaves();
    expect(world.hooks.onFightBegun).not.toHaveBeenCalled();
    world.tweens.shift()?.onComplete();
    expect(world.hooks.onFightBegun).toHaveBeenCalledTimes(1);
  });

  it("is no longer engaged once it stands down", () => {
    const world = setup();
    begin(world);
    world.state.solved = true;
    world.system.update(16);
    expect(world.system.engaged).toBe(false);
  });

  it("ignores the mission of another floor", () => {
    const world = setup();
    world.emit(GameEvents.MISSION_ACCEPTED, "fase_2_andar_3");
    expect(world.hooks.dismissGuide).not.toHaveBeenCalled();
  });

  it("does not come to a floor already solved", () => {
    const world = setup(true);
    world.emit(GameEvents.MISSION_ACCEPTED, MISSION);
    expect(world.hooks.dismissGuide).not.toHaveBeenCalled();
  });

  it("moves along its path once the fight begins", () => {
    const world = setup();
    begin(world);
    world.system.update(1000);
    expect(world.boss.x).toBeCloseTo(BOSS.SPEED * 6);
    expect(world.boss.y).toBe(0);
  });

  it("fires the switch's laser and hands E to the other switch once it is off", () => {
    const world = setup();
    begin(world);
    expect(press(world, 900)).toBe(true);
    expect(world.lasers[0].fire).toHaveBeenCalledWith(BOSS.LASER_ON_MS);
    expect(world.sw5.play).toHaveBeenCalled();
    expect(AudioManager.playSfx).toHaveBeenCalledTimes(1);
    expect(AudioManager.playSfx).toHaveBeenCalledWith(BOSS.LASER_SOUND);
    expect(press(world, 900)).toBe(false);
    expect(press(world, 3900)).toBe(false);
    expect(AudioManager.playSfx).toHaveBeenCalledTimes(1);

    world.system.update(BOSS.LASER_ON_MS - 1);
    expect(press(world, 3900)).toBe(false);
    world.system.update(1);
    expect(world.sw5.frame).toBe(BOSS.SWITCH.SPENT_FRAME);
    expect(world.sw4.frame).toBe(BOSS.SWITCH.READY_FRAME);
    expect(press(world, 3900)).toBe(true);
    expect(world.lasers[1].fire).toHaveBeenCalled();
    expect(AudioManager.playSfx).toHaveBeenCalledTimes(2);
  });

  it("shows the E hint only over the switch that answers", () => {
    const world = setup();
    const [left, right] = world.system.hintTargets();
    expect(left.active).toBe(false);
    begin(world);
    expect(left.active).toBe(true);
    expect(right.active).toBe(false);
  });

  it("takes one hit per shot, blinking red", () => {
    const world = setup();
    begin(world);
    world.lasers[0].beam = BEAM_ACROSS;
    press(world, 900);
    world.lasers[0].phase = "on";
    world.system.update(16);
    world.system.update(16);
    expect(useGameUIStore.getState().bossHealth?.remaining).toBe(
      BOSS.HEALTH - 1,
    );
    expect(world.boss.setTint).toHaveBeenCalledWith(BOSS.HIT.TINT);
    expect(AudioManager.playSfx).toHaveBeenCalledWith(
      BOSS.HIT.SOUND,
      BOSS.HIT.SOUND_VOLUME,
    );

    world.system.update(BOSS.HIT.BLINKS * 2 * BOSS.HIT.BLINK_MS);
    expect(world.boss.tinted).toBe(false);
  });

  it("plays its hit sheet twice over its stop, in the stop's time", () => {
    const world = setup();
    const { STAGGER_MS, PLAYS } = BOSS.HIT;
    expect(world.scene.anims.create).toHaveBeenCalledWith(
      expect.objectContaining({
        key: HIT,
        duration: STAGGER_MS / PLAYS,
        repeat: PLAYS - 1,
      }),
    );
  });

  it("stops when a beam hits it, sways about the spot, then moves on", () => {
    const world = setup();
    begin(world);
    world.system.update(500);
    world.lasers[0].beam = BEAM_ACROSS;
    press(world, 900);
    world.lasers[0].phase = "on";
    world.system.update(16);
    const x = world.boss.x;
    expect(world.boss.play).toHaveBeenLastCalledWith(HIT);
    expect(world.boss.chain).toHaveBeenLastCalledWith(FLAP);

    world.lasers[0].phase = "off";
    const { STAGGER_MS, SWAY } = BOSS.HIT;
    const reach = SWAY.PX * BOSS.SCALE;
    const seen: number[] = [];
    for (let at = 0; at < STAGGER_MS - 50; at += 50) {
      world.system.update(50);
      seen.push(world.boss.x - x);
      expect(world.boss.y).toBe(0);
    }
    expect(Math.max(...seen)).toBeGreaterThan(0);
    expect(Math.min(...seen)).toBeLessThan(0);
    for (const sway of seen) expect(Math.abs(sway)).toBeLessThanOrEqual(reach);

    world.system.update(50);
    expect(world.boss.x).toBe(x);
    world.system.update(100);
    expect(world.boss.x).toBeCloseTo(x + BOSS.SPEED * 6 * 0.1);
  });

  it("is not hit by a beam that misses it", () => {
    const world = setup();
    begin(world);
    press(world, 900);
    world.lasers[0].phase = "on";
    world.system.update(16);
    expect(useGameUIStore.getState().bossHealth?.remaining).toBe(BOSS.HEALTH);
  });

  it("is beaten by its last hit and turns the terminal on once gone", () => {
    const world = setup();
    begin(world);
    for (let shot = 0; shot < BOSS.HEALTH; shot++) shoot(world, shot % 2);
    expect(useGameUIStore.getState().bossHealth?.remaining).toBe(0);
    expect(world.hooks.onDefeated).not.toHaveBeenCalled();
    expect(press(world, 900)).toBe(false);
    expect(press(world, 3900)).toBe(false);

    // It stays on its hit sheet's last frame as it fades out.
    expect(world.boss.play).toHaveBeenLastCalledWith(HIT);
    expect(world.boss.chain).toHaveBeenLastCalledWith();

    world.tweens.shift()?.onComplete();
    expect(world.hooks.onDefeated).toHaveBeenCalledTimes(1);
    expect(world.boss.visible).toBe(false);
    expect(useGameUIStore.getState().bossHealth).toBeNull();
  });

  it("sends Marli back to the respawn point when it touches her", () => {
    const world = setup();
    begin(world);
    world.system.update(16);
    expect(world.hooks.sendPlayerBack).not.toHaveBeenCalled();

    Object.assign(world.player.body, {
      left: world.boss.x - 10,
      right: world.boss.x + 10,
      top: world.boss.y - 20,
      bottom: world.boss.y + 20,
    });
    world.system.update(0);
    expect(world.hooks.sendPlayerBack).toHaveBeenCalledWith(RESPAWN);
  });

  it("does not touch her past the inset of its art", () => {
    const world = setup();
    begin(world);
    // The art is 100 px wide; its touch starts 20 px in from each side.
    Object.assign(world.player.body, {
      left: world.boss.x + 35,
      right: world.boss.x + 60,
      top: world.boss.y - 20,
      bottom: world.boss.y + 20,
    });
    world.system.update(0);
    expect(world.hooks.sendPlayerBack).not.toHaveBeenCalled();
  });

  it("stands down when the floor is solved another way", () => {
    const world = setup();
    begin(world);
    world.state.solved = true;
    world.system.update(16);
    expect(world.boss.visible).toBe(false);
    expect(useGameUIStore.getState().bossHealth).toBeNull();
    expect(press(world, 900)).toBe(false);
    expect(world.hooks.onDefeated).not.toHaveBeenCalled();
  });

  it("moves a while before it attacks", () => {
    const world = setup();
    begin(world);
    const { MIN_DELAY_MS, MAX_DELAY_MS } = BOSS.MULTI_ATTACK;
    world.system.update(MIN_DELAY_MS - 1);
    expect(world.boss.play).not.toHaveBeenCalledWith(MULTI);

    world.system.update(MAX_DELAY_MS - MIN_DELAY_MS + 1);
    expect(world.boss.play).toHaveBeenLastCalledWith(MULTI);
    expect(world.boss.chain).toHaveBeenCalledWith(FLAP);
  });

  it("stands still while it attacks, throws on the last frame and moves on", () => {
    const world = setup();
    begin(world);
    startAttack(world);
    const { x, y } = world.boss;
    world.system.update(500);
    expect(world.boss.x).toBe(x);
    expect(world.boss.y).toBe(y);

    showAttackFrame(world, false);
    expect(world.thrown()).toHaveLength(0);
    expect(AudioManager.playSfx).not.toHaveBeenCalled();
    showAttackFrame(world, true);
    expect(world.thrown()).toHaveLength(8);
    expect(AudioManager.playSfx).toHaveBeenCalledTimes(1);
    expect(AudioManager.playSfx).toHaveBeenCalledWith(
      BOSS.PROJECTILE.LAUNCH_SOUND,
    );
    // The first one leaves upward from the middle of the art's top side.
    expect(world.thrown()[0]).toMatchObject({ x, y: y - 30, rotation: 0 });

    world.system.update(100);
    expect(world.boss.x).not.toBe(x);
  });

  it("sends Marli back to the respawn point when a drill reaches her", () => {
    const world = setup();
    begin(world);
    startAttack(world);
    showAttackFrame(world, true);
    // In the way of the drill thrown right, clear of the boss's touch.
    Object.assign(world.player.body, {
      left: world.boss.x + 150,
      right: world.boss.x + 170,
      top: world.boss.y - 20,
      bottom: world.boss.y + 20,
    });
    world.system.update(200);
    expect(world.hooks.sendPlayerBack).toHaveBeenCalledWith(RESPAWN);
    expect(world.thrown()[2].destroy).toHaveBeenCalledTimes(1);
    expect(sparksIn(world, DRILL_TINTS)?.explode).toHaveBeenCalledTimes(1);
  });

  it("breaks its drills into sparks in their own colors on a wall", () => {
    const world = setup();
    begin(world);
    startAttack(world);
    showAttackFrame(world, true);
    world.state.solid = () => true;
    world.system.update(16);
    for (const drill of world.thrown()) {
      expect(drill.destroy).toHaveBeenCalledTimes(1);
    }
    expect(sparksIn(world, DRILL_TINTS)?.explode).toHaveBeenCalledTimes(8);
    expect(sparksIn(world, ORB_TINTS)).toBeUndefined();
    expect(world.hooks.sendPlayerBack).not.toHaveBeenCalled();
  });

  it("breaks its drills in flight into sparks once beaten", () => {
    const world = setup();
    begin(world);
    startAttack(world);
    showAttackFrame(world, true);
    for (let shot = 0; shot < BOSS.HEALTH; shot++) shoot(world, shot % 2);
    expect(world.thrown()).toHaveLength(8);
    for (const drill of world.thrown()) {
      expect(drill.destroy).toHaveBeenCalledTimes(1);
    }
    expect(sparksIn(world, DRILL_TINTS)?.explode).toHaveBeenCalledTimes(8);
  });

  it("takes hits while it attacks, and throws nothing once beaten", () => {
    const world = setup();
    begin(world);
    startAttack(world);
    for (let shot = 0; shot < BOSS.HEALTH; shot++) shoot(world, shot % 2);
    expect(useGameUIStore.getState().bossHealth?.remaining).toBe(0);

    jest.mocked(AudioManager.playSfx).mockClear();
    showAttackFrame(world, true);
    expect(world.thrown()).toHaveLength(0);
    expect(AudioManager.playSfx).not.toHaveBeenCalledWith(
      BOSS.PROJECTILE.LAUNCH_SOUND,
    );
  });

  it("has its attack cut short by a hit, then plays the same attack after a new wait", () => {
    const world = setup();
    begin(world);
    startAttack(world);
    expect(world.boss.play).toHaveBeenLastCalledWith(MULTI);
    world.lasers[0].beam = BEAM_ACROSS;
    press(world, 900);
    world.lasers[0].phase = "on";
    world.system.update(16);
    expect(world.boss.play).toHaveBeenLastCalledWith(HIT);
    // Only the flap follows the hit, not the one the attack chained.
    expect(world.boss.chain).toHaveBeenCalledWith();
    expect(world.boss.chain).toHaveBeenLastCalledWith(FLAP);

    showAttackFrame(world, true);
    expect(world.thrown()).toHaveLength(0);

    world.lasers[0].phase = "off";
    world.system.update(BOSS.HIT.STAGGER_MS);
    const { x } = world.boss;
    world.system.update(BOSS.MULTI_ATTACK.MIN_DELAY_MS - 100);
    expect(world.boss.x).not.toBe(x);
    expect(world.boss.play).toHaveBeenLastCalledWith(HIT);
    startAttack(world);
    expect(world.boss.play).toHaveBeenLastCalledWith(MULTI);
  });

  it("breaks its drills in flight into sparks when the floor is solved another way", () => {
    const world = setup();
    begin(world);
    startAttack(world);
    showAttackFrame(world, true);
    world.state.solved = true;
    world.system.update(16);
    for (const drill of world.thrown()) {
      expect(drill.destroy).toHaveBeenCalledTimes(1);
    }
    expect(sparksIn(world, DRILL_TINTS)?.explode).toHaveBeenCalledTimes(8);
  });

  it("takes turns between its attacks, the multi one first", () => {
    const world = setup();
    begin(world);
    startAttack(world);
    expect(world.boss.play).toHaveBeenLastCalledWith(MULTI);
    showAttackFrame(world, true);

    startAttack(world);
    expect(world.boss.play).toHaveBeenLastCalledWith(AIM);
    expect(world.boss.chain).toHaveBeenLastCalledWith(FLAP);
    showAttackFrame(world, true, AIM);

    startAttack(world);
    expect(world.boss.play).toHaveBeenLastCalledWith(MULTI);
  });

  it("stands still while it aims, then throws one orb from between its eyes toward Marli", () => {
    const world = setup();
    begin(world);
    startAim(world);
    const { x, y } = world.boss;
    world.system.update(500);
    expect(world.boss.x).toBe(x);
    expect(world.boss.y).toBe(y);

    const launchY = y + BOSS.AIM_ATTACK.LAUNCH.y * BOSS.SCALE;
    // To the right of the eyes, on their height, clear of the boss's touch.
    Object.assign(world.player.body, {
      left: x + 400,
      right: x + 420,
      top: launchY - 40,
      bottom: launchY + 40,
    });
    const before = world.thrown().length;
    showAttackFrame(world, false, AIM);
    expect(world.thrown()).toHaveLength(before);
    expect(AudioManager.playSfx).not.toHaveBeenCalledWith(
      BOSS.ORB.LAUNCH_SOUND,
    );
    showAttackFrame(world, true, AIM);
    expect(world.thrown()).toHaveLength(before + 1);
    expect(AudioManager.playSfx).toHaveBeenCalledWith(BOSS.ORB.LAUNCH_SOUND);
    const orb = world.thrown()[before];
    expect(orb).toMatchObject({ texture: BOSS.ORB.TEXTURE.key, x, y: launchY });

    world.system.update(100);
    expect(orb.x).toBeCloseTo(x + (BOSS.ORB.SPEED * MAP_SCALE) / 10);
    expect(orb.y).toBeCloseTo(launchY);
    expect(world.boss.x).not.toBe(x);
  });

  it("sends Marli back to the respawn point when the orb reaches her", () => {
    const world = setup();
    begin(world);
    startAim(world);
    const { x, y } = world.boss;
    Object.assign(world.player.body, {
      left: x + 400,
      right: x + 420,
      top: y - 40,
      bottom: y + 60,
    });
    showAttackFrame(world, true, AIM);
    world.system.update(1000);
    expect(world.hooks.sendPlayerBack).toHaveBeenCalledWith(RESPAWN);
    expect(sparksIn(world, ORB_TINTS)?.explode).toHaveBeenCalledTimes(1);
  });

  it("breaks the orb into sparks in its own colors on a wall", () => {
    const world = setup();
    begin(world);
    startAim(world);
    showAttackFrame(world, true, AIM);
    const orb = world.thrown().at(-1);
    world.state.solid = () => true;
    world.system.update(16);
    expect(sparksIn(world, ORB_TINTS)?.explode).toHaveBeenCalledWith(
      BOSS.SPARKS.COUNT,
      orb?.x,
      orb?.y,
    );
    expect(orb?.destroy).toHaveBeenCalledTimes(1);
    expect(world.hooks.sendPlayerBack).not.toHaveBeenCalled();
  });

  it("throws the orb at once without the aimed attack's art", () => {
    const world = setup();
    begin(world);
    startAttack(world);
    showAttackFrame(world, true);
    world.animKeys.delete(AIM);
    const before = world.thrown().length;
    startAttack(world);
    expect(world.boss.play).not.toHaveBeenCalledWith(AIM);
    expect(world.thrown()).toHaveLength(before + 1);
  });

  it("lets go of the scene and the HUD on destroy", () => {
    const world = setup();
    begin(world);
    startAttack(world);
    showAttackFrame(world, true);
    world.system.destroy();
    expect(world.handlers).toHaveLength(0);
    expect(world.boss.destroy).toHaveBeenCalled();
    for (const drill of world.thrown()) {
      expect(drill.destroy).toHaveBeenCalled();
    }
    expect(useGameUIStore.getState().bossHealth).toBeNull();
  });
});
