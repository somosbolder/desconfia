import type * as Phaser from "phaser";
import { LASER } from "../objects/LaserConfig";
import {
  beamBox,
  boxesOverlap,
  crackleOffsets,
  firedPhase,
  type LaserHitArea,
  laserHitting,
  laserPhase,
  laserSprites,
  readLaserSettings,
  respawnPointId,
  respawnPosition,
} from "./laser";

/** The Tiled type of a property value, by its JS type. */
const TILED_TYPES: Record<string, string> = { number: "int", boolean: "bool" };

function tiledLaser(
  properties: Record<string, unknown>,
): Phaser.Types.Tilemaps.TiledObject {
  return {
    id: 7,
    name: "LZ_1",
    type: "Laser",
    x: 100,
    y: 200,
    point: true,
    properties: Object.entries(properties).map(([name, value]) => ({
      name,
      type: TILED_TYPES[typeof value] ?? "string",
      value,
    })),
  } as Phaser.Types.Tilemaps.TiledObject;
}

describe("readLaserSettings", () => {
  it("reads every property from Tiled", () => {
    const obj = tiledLaser({
      onMs: 800,
      offMs: 1200,
      startOffsetMs: 400,
      warningMs: 300,
      direction: "down",
      range: 96,
      receptor: true,
    });
    expect(readLaserSettings(obj)).toEqual({
      onMs: 800,
      offMs: 1200,
      startOffsetMs: 400,
      warningMs: 300,
      direction: "down",
      range: 96,
      receptor: true,
    });
  });

  it("takes the config default for each missing property", () => {
    expect(readLaserSettings(tiledLaser({}))).toEqual(LASER.DEFAULTS);
  });

  it("reads the direction in any case", () => {
    expect(readLaserSettings(tiledLaser({ direction: "Up" })).direction).toBe(
      "up",
    );
  });

  it("accepts zero off time and zero warning", () => {
    const settings = readLaserSettings(tiledLaser({ offMs: 0, warningMs: 0 }));
    expect(settings).toMatchObject({ offMs: 0, warningMs: 0 });
  });

  it("falls back to the default and warns on an invalid value", () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
    const obj = tiledLaser({
      onMs: 0,
      offMs: -1,
      startOffsetMs: "soon",
      warningMs: -5,
      direction: "diagonal",
      range: 0,
      receptor: "yes",
    });
    expect(readLaserSettings(obj)).toEqual(LASER.DEFAULTS);
    expect(warn).toHaveBeenCalledTimes(7);
    warn.mockRestore();
  });
});

describe("laserPhase", () => {
  const timing = {
    onMs: 1000,
    offMs: 2000,
    startOffsetMs: 500,
    warningMs: 300,
  };

  it("stays off until the start offset, warning just before it", () => {
    expect(laserPhase(0, timing)).toBe("off");
    expect(laserPhase(199, timing)).toBe("off");
    expect(laserPhase(200, timing)).toBe("warning");
    expect(laserPhase(499, timing)).toBe("warning");
    expect(laserPhase(500, timing)).toBe("on");
  });

  it("stays on for onMs, then off for offMs, warning before the next turn on", () => {
    expect(laserPhase(1499, timing)).toBe("on");
    expect(laserPhase(1500, timing)).toBe("off");
    expect(laserPhase(3199, timing)).toBe("off");
    expect(laserPhase(3200, timing)).toBe("warning");
    expect(laserPhase(3500, timing)).toBe("on");
  });

  it("repeats the cycle", () => {
    const period = timing.onMs + timing.offMs;
    for (const t of [600, 1600, 3300]) {
      expect(laserPhase(t + 5 * period, timing)).toBe(laserPhase(t, timing));
    }
  });

  it("never warns with a zero warning", () => {
    const noWarning = { ...timing, warningMs: 0 };
    expect(laserPhase(499, noWarning)).toBe("off");
    expect(laserPhase(3499, noWarning)).toBe("off");
  });

  it("stays on after the offset with no off time", () => {
    const always = { ...timing, offMs: 0 };
    for (const t of [500, 1500, 10_000]) {
      expect(laserPhase(t, always)).toBe("on");
    }
  });

  it("warns through the whole off time when the warning is longer", () => {
    const short = { ...timing, offMs: 200, warningMs: 300 };
    expect(laserPhase(1500, short)).toBe("warning");
    expect(laserPhase(1699, short)).toBe("warning");
    expect(laserPhase(1700, short)).toBe("on");
  });
});

describe("firedPhase", () => {
  it("is on until the shot ends, and off from then on", () => {
    expect(firedPhase(0, 1000)).toBe("on");
    expect(firedPhase(999, 1000)).toBe("on");
    expect(firedPhase(1000, 1000)).toBe("off");
  });

  it("is off before a switch ever fired it", () => {
    expect(firedPhase(0, 0)).toBe("off");
  });
});

describe("beamBox", () => {
  it("runs from the emitter toward each direction", () => {
    expect(beamBox(100, 200, "right", 60, 4)).toEqual({
      left: 100,
      right: 160,
      top: 198,
      bottom: 202,
    });
    expect(beamBox(100, 200, "left", 60, 4)).toEqual({
      left: 40,
      right: 100,
      top: 198,
      bottom: 202,
    });
    expect(beamBox(100, 200, "down", 60, 4)).toEqual({
      left: 98,
      right: 102,
      top: 200,
      bottom: 260,
    });
    expect(beamBox(100, 200, "up", 60, 4)).toEqual({
      left: 98,
      right: 102,
      top: 140,
      bottom: 200,
    });
  });
});

describe("laserSprites", () => {
  const sprite = (
    name: string,
    originX: number,
    originY: number,
    flipX = false,
    flipY = false,
  ) => ({ sprite: name, originX, originY, flipX, flipY });

  it("puts the canon behind the emitter and the receptor past the end", () => {
    expect(laserSprites("right")).toEqual({
      canon: sprite("CANON_RIGHT", 1, 0.5),
      receptor: sprite("RECEPTOR_LEFT", 0, 0.5),
    });
    expect(laserSprites("down")).toEqual({
      canon: sprite("CANON_DOWN", 0.5, 1),
      receptor: sprite("RECEPTOR_UP", 0.5, 0),
    });
  });

  it("mirrors the right and down art for left and up", () => {
    expect(laserSprites("left")).toEqual({
      canon: sprite("CANON_RIGHT", 0, 0.5, true),
      receptor: sprite("RECEPTOR_LEFT", 1, 0.5, true),
    });
    expect(laserSprites("up")).toEqual({
      canon: sprite("CANON_DOWN", 0.5, 0, false, true),
      receptor: sprite("RECEPTOR_UP", 0.5, 1, false, true),
    });
  });
});

describe("crackleOffsets", () => {
  it("keeps both ends on the beam's line", () => {
    const offsets = crackleOffsets(100, 10, 5, () => 1);
    expect(offsets).toHaveLength(11);
    expect(offsets[0]).toBe(0);
    expect(offsets[10]).toBe(0);
  });

  it("swings the bends up to the amplitude to either side", () => {
    expect(crackleOffsets(30, 10, 5, () => 0)).toEqual([0, -5, -5, 0]);
    expect(crackleOffsets(30, 10, 5, () => 1)).toEqual([0, 5, 5, 0]);
    for (const offset of crackleOffsets(400, 4, 9)) {
      expect(Math.abs(offset)).toBeLessThanOrEqual(9);
    }
  });

  it("stays a straight line on a beam shorter than a step", () => {
    expect(crackleOffsets(3, 10, 5)).toEqual([0, 0]);
  });

  it("swings inside the area that hits Marli", () => {
    expect(LASER.LOOK.CRACKLE_AMPLITUDE).toBeLessThanOrEqual(
      LASER.BEAM_THICKNESS / 2,
    );
  });
});

describe("boxesOverlap", () => {
  const box = { left: 0, right: 10, top: 0, bottom: 10 };

  it("finds shared area and ignores touching edges", () => {
    expect(boxesOverlap(box, { left: 9, right: 20, top: 5, bottom: 6 })).toBe(
      true,
    );
    expect(boxesOverlap(box, { left: 10, right: 20, top: 0, bottom: 10 })).toBe(
      false,
    );
    expect(boxesOverlap(box, { left: 0, right: 10, top: 11, bottom: 20 })).toBe(
      false,
    );
  });
});

describe("respawn point", () => {
  const SCALE = 3;
  const spawn = { x: 900, y: 600 };
  const layers = [
    {
      objects: [
        { id: 31, name: "RP_1", x: 50, y: 80 },
      ] as Phaser.Types.Tilemaps.TiledObject[],
    },
  ];

  it("reads the id of the object property", () => {
    expect(respawnPointId(tiledLaser({ respawnPoint: 31 }))).toBe(31);
  });

  it("has no id when the property is missing or left empty", () => {
    expect(respawnPointId(tiledLaser({}))).toBeNull();
    expect(respawnPointId(tiledLaser({ respawnPoint: 0 }))).toBeNull();
  });

  it("respawns at the object it points to, in world px", () => {
    expect(respawnPosition(31, layers, SCALE, spawn)).toEqual({
      x: 150,
      y: 240,
    });
  });

  it("respawns at the map's spawn without a respawn point", () => {
    expect(respawnPosition(null, layers, SCALE, spawn)).toBe(spawn);
  });

  it("respawns at the map's spawn when no object has the id", () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
    expect(respawnPosition(99, layers, SCALE, spawn)).toBe(spawn);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});

describe("laserHitting", () => {
  const player = { left: 100, right: 120, top: 50, bottom: 110 };
  const across: LaserHitArea = {
    phase: "on",
    beam: { left: 0, right: 300, top: 80, bottom: 84 },
  };

  it("hits while the beam is on and crosses her", () => {
    expect(laserHitting([across], player, true, false)).toBe(across);
  });

  it("does not hit while off or warning", () => {
    for (const phase of ["off", "warning"] as const) {
      expect(
        laserHitting([{ ...across, phase }], player, true, false),
      ).toBeNull();
    }
  });

  it("does not hit beyond the range", () => {
    const short = { ...across, beam: { ...across.beam, right: 100 } };
    expect(laserHitting([short], player, true, false)).toBeNull();
  });

  it("does not hit while she cannot move", () => {
    expect(laserHitting([across], player, false, false)).toBeNull();
  });

  it("does not hit again while a hit is taking her back", () => {
    expect(laserHitting([across], player, true, true)).toBeNull();
  });
});
