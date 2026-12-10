import { AudioManager } from "../audio";
import type { Laser } from "../objects/Laser";
import type { Player } from "../objects/Player";
import { LaserSystem, type LaserSystemHooks } from "./LaserSystem";
import { type Box, laserPhase } from "./laser";

jest.mock("phaser", () => ({
  Cameras: {
    Scene2D: {
      Events: {
        FADE_OUT_COMPLETE: "camerafadeoutcomplete",
        FADE_IN_COMPLETE: "camerafadeincomplete",
      },
    },
  },
}));

jest.mock("../audio", () => ({
  AudioManager: { playSfx: jest.fn() },
}));

const TIMING = { onMs: 1000, offMs: 1000, startOffsetMs: 0, warningMs: 0 };
const RESPAWN = { x: 640, y: 320 };

/** A laser whose beam crosses Marli where she starts. */
function fakeLaser() {
  const laser = {
    laserId: "LZ_1",
    phase: "off",
    beam: { left: 0, right: 500, top: 95, bottom: 105 } as Box,
    step: jest.fn((elapsedMs: number) => {
      laser.phase = laserPhase(elapsedMs, TIMING);
    }),
  };
  return laser;
}

function fakePlayer() {
  const body = {
    enable: true,
    left: 90,
    right: 110,
    top: 60,
    bottom: 140,
    stop: jest.fn(),
    setAllowGravity: jest.fn(),
    reset: jest.fn((x: number, y: number) => {
      player.x = x;
      player.y = y;
      body.left = x - 10;
      body.right = x + 10;
      body.top = y - 40;
      body.bottom = y + 40;
    }),
  };
  const player = {
    x: 100,
    y: 100,
    body,
    isDead: false,
    isHeld: false,
    isInDialogue: false,
    isRiding: false,
    isApproaching: false,
    isOnPhone: false,
    setTint: jest.fn(),
    clearTint: jest.fn(),
  };
  return player;
}

function fakeScene() {
  const delayed: (() => void)[] = [];
  const tweens: { onComplete: () => void }[] = [];
  const cameraOnce = new Map<string, () => void>();
  const ring = {
    setStrokeStyle: () => ring,
    setDepth: () => ring,
    setScale: () => ring,
    destroy: jest.fn(),
  };
  const camera = {
    followOffset: { x: 0, y: 0 },
    shake: jest.fn(),
    fadeOut: jest.fn(),
    fadeIn: jest.fn(),
    centerOn: jest.fn(),
    once: (event: string, fn: () => void) => cameraOnce.set(event, fn),
  };
  const scene = {
    cameras: { main: camera },
    time: { delayedCall: (_ms: number, fn: () => void) => delayed.push(fn) },
    add: { circle: () => ring },
    tweens: {
      add: (config: { onComplete: () => void }) => tweens.push(config),
    },
  };
  return { scene, camera, delayed, tweens, cameraOnce };
}

function setup() {
  const laser = fakeLaser();
  const player = fakePlayer();
  const world = fakeScene();
  const hooks: LaserSystemHooks = {
    respawnAt: jest.fn(() => RESPAWN),
    returnHeldItems: jest.fn(),
    onHit: jest.fn(),
  };
  const system = new LaserSystem(
    world.scene as unknown as Phaser.Scene,
    [laser as unknown as Laser],
    player as unknown as Player,
    3,
    hooks,
  );
  return { system, laser, player, hooks, ...world };
}

/** Runs the hit's flash, both fades and the ring, in order. */
function finishRespawn(world: ReturnType<typeof setup>) {
  world.delayed.shift()?.();
  world.cameraOnce.get("camerafadeoutcomplete")?.();
  world.cameraOnce.get("camerafadeincomplete")?.();
  world.tweens.shift()?.onComplete();
}

describe("LaserSystem", () => {
  beforeEach(() => jest.clearAllMocks());

  it("steps the lasers with the game time of each frame", () => {
    const { system, laser } = setup();
    system.update(100);
    system.update(50);
    expect(laser.step).toHaveBeenLastCalledWith(150);
  });

  it("holds the cycle while no frame runs, as when the game pauses", () => {
    const world = setup();
    world.player.x = 900;
    world.player.body.left = 890;
    world.player.body.right = 910;
    world.system.update(900);
    // Paused: no update. The next frame picks up where the cycle was.
    world.system.update(16);
    expect(world.laser.step).toHaveBeenLastCalledWith(916);
    expect(world.laser.phase).toBe("on");
  });

  it("does not hit while the beam is off", () => {
    const { system, hooks } = setup();
    system.update(1500);
    expect(hooks.onHit).not.toHaveBeenCalled();
  });

  it("holds her, flashes her and plays the hit sound on a hit", () => {
    const { system, player, hooks, camera, laser } = setup();
    system.update(16);
    expect(hooks.onHit).toHaveBeenCalledWith(laser, 1);
    expect(player.isHeld).toBe(true);
    expect(player.body.stop).toHaveBeenCalled();
    expect(player.setTint).toHaveBeenCalled();
    expect(camera.shake).toHaveBeenCalled();
    expect(AudioManager.playSfx).toHaveBeenCalled();
  });

  it("respawns her once, however many frames she stays in the beam", () => {
    const { system, hooks } = setup();
    for (let i = 0; i < 30; i++) system.update(16);
    expect(hooks.onHit).toHaveBeenCalledTimes(1);
  });

  it("moves her at rest to the respawn point in the dark", () => {
    const world = setup();
    world.system.update(16);
    expect(world.hooks.returnHeldItems).not.toHaveBeenCalled();

    world.delayed.shift()?.();
    expect(world.player.clearTint).toHaveBeenCalled();
    expect(world.camera.fadeOut).toHaveBeenCalled();

    world.cameraOnce.get("camerafadeoutcomplete")?.();
    expect(world.hooks.returnHeldItems).toHaveBeenCalled();
    expect(world.player.body.reset).toHaveBeenCalledWith(RESPAWN.x, RESPAWN.y);
    expect(world.camera.fadeIn).toHaveBeenCalled();
  });

  it("gives control back only after the respawn ring plays", () => {
    const world = setup();
    world.system.update(16);
    world.delayed.shift()?.();
    world.cameraOnce.get("camerafadeoutcomplete")?.();
    world.cameraOnce.get("camerafadeincomplete")?.();
    expect(world.player.isHeld).toBe(true);
    expect(world.tweens).toHaveLength(1);

    world.tweens.shift()?.onComplete();
    expect(world.player.isHeld).toBe(false);
  });

  it("can hit her again after she respawned, counting the hits", () => {
    const world = setup();
    world.system.update(16);
    finishRespawn(world);
    // Back in the beam, which is still on.
    world.player.body.reset(100, 100);
    world.system.update(16);
    expect(world.hooks.onHit).toHaveBeenLastCalledWith(world.laser, 2);
  });

  it.each([
    "isHeld",
    "isInDialogue",
    "isRiding",
    "isApproaching",
    "isOnPhone",
    "isDead",
  ] as const)("does not hit her while %s", (state) => {
    const { system, player, hooks } = setup();
    player[state] = true;
    system.update(16);
    expect(hooks.onHit).not.toHaveBeenCalled();
  });

  describe("sendBack", () => {
    const SPOT = { x: 900, y: 400 };

    /** Laser cycle off, so only `sendBack` moves her. */
    function offSetup() {
      const world = setup();
      world.laser.step.mockImplementation(() => {
        world.laser.phase = "off";
      });
      return world;
    }

    it("sends her to the spot the way a hit does, without counting a hit", () => {
      const world = offSetup();
      expect(world.system.sendBack(SPOT)).toBe(true);
      expect(world.player.isHeld).toBe(true);
      expect(world.player.setTint).toHaveBeenCalled();
      expect(world.camera.shake).toHaveBeenCalled();
      expect(world.hooks.onHit).not.toHaveBeenCalled();

      finishRespawn(world);
      expect(world.hooks.returnHeldItems).toHaveBeenCalled();
      expect(world.player.body.reset).toHaveBeenCalledWith(SPOT.x, SPOT.y);
      expect(world.hooks.respawnAt).not.toHaveBeenCalled();
      expect(world.player.isHeld).toBe(false);
    });

    it("does nothing while a hit is already taking her back", () => {
      const world = setup();
      world.system.update(16);
      expect(world.system.sendBack(SPOT)).toBe(false);
    });

    it("does nothing while she cannot be hit", () => {
      const world = offSetup();
      world.player.isInDialogue = true;
      expect(world.system.sendBack(SPOT)).toBe(false);
      expect(world.player.isHeld).toBe(false);
    });

    it("keeps a laser from hitting her on the way", () => {
      const world = setup();
      world.system.sendBack(SPOT);
      world.system.update(16);
      expect(world.hooks.onHit).not.toHaveBeenCalled();
    });
  });

  it("does not hit her while her body is off, as on a ride", () => {
    const { system, player, hooks } = setup();
    player.body.enable = false;
    system.update(16);
    expect(hooks.onHit).not.toHaveBeenCalled();
  });
});
