import type * as Phaser from "phaser";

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

const MISSION = "fase_2_andar_4";
const RESPAWN = { x: 3576, y: 1224 };
/** Across the whole path of the boss, so any shot hits it. */
const BEAM_ACROSS: Box = { left: -5000, right: 5000, top: -10, bottom: 10 };
/** Away from the path of the boss, so no shot hits it. */
const BEAM_AWAY: Box = { left: -5000, right: 5000, top: 900, bottom: 910 };

/** A chainable game object, with the size the boss and switches need. */
function fakeObject(x: number, y: number) {
  const obj = {
    x,
    y,
    visible: true,
    displayWidth: 100,
    displayHeight: 60,
    tinted: false,
    frame: 0 as number | string,
    setOrigin: () => obj,
    setScale: () => obj,
    setDepth: () => obj,
    setAlpha: () => obj,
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

function fakeScene() {
  const handlers: { event: string; fn: (...args: never[]) => void }[] = [];
  const tweens: { delay?: number; onComplete: () => void }[] = [];
  const images: ReturnType<typeof fakeObject>[] = [];
  const sprites: ReturnType<typeof fakeObject>[] = [];
  const camera = { shake: jest.fn() };
  const scene = {
    add: {
      image: (x: number, y: number) => {
        const image = fakeObject(x, y);
        images.push(image);
        return image;
      },
      sprite: (x: number, y: number) => {
        const sprite = fakeObject(x, y);
        sprites.push(sprite);
        return sprite;
      },
    },
    textures: { exists: () => true },
    anims: {
      exists: () => false,
      create: jest.fn(),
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
  return { scene, emit, tweens, images, sprites, camera, handlers };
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
  const state = { solved };
  const hooks: BossSystemHooks = {
    dismissGuide: jest.fn((done: () => void) => {
      guideGone = done;
    }),
    sendPlayerBack: jest.fn(),
    isFloorSolved: () => state.solved,
    onDefeated: jest.fn(),
  };
  const config: BossSetup = {
    missionId: MISSION,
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
    6,
  );
  const boss = world.images[0];
  const [sw5, , sw4] = world.sprites;
  const guideLeaves = () => guideGone?.();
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
  };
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
    expect(press(world, 900)).toBe(false);
    expect(press(world, 3900)).toBe(false);

    world.system.update(BOSS.LASER_ON_MS - 1);
    expect(press(world, 3900)).toBe(false);
    world.system.update(1);
    expect(world.sw5.frame).toBe(BOSS.SWITCH.SPENT_FRAME);
    expect(world.sw4.frame).toBe(BOSS.SWITCH.READY_FRAME);
    expect(press(world, 3900)).toBe(true);
    expect(world.lasers[1].fire).toHaveBeenCalled();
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

  it("lets go of the scene and the HUD on destroy", () => {
    const world = setup();
    begin(world);
    world.system.destroy();
    expect(world.handlers).toHaveLength(0);
    expect(world.boss.destroy).toHaveBeenCalled();
    expect(useGameUIStore.getState().bossHealth).toBeNull();
  });
});
