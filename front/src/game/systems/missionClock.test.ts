import { formatClock, MissionClock, minutesLeft } from "./missionClock";

const MINUTE = 60_000;
const CONFIG = {
  durationMs: 12 * MINUTE,
  alertsAtMs: [6 * MINUTE, 2 * MINUTE],
};

describe("MissionClock", () => {
  it("starts on the full duration, not critical", () => {
    const clock = new MissionClock(CONFIG);

    expect(clock.remainingMs).toBe(12 * MINUTE);
    expect(clock.critical).toBe(false);
    expect(clock.expired).toBe(false);
  });

  it("counts the delta down", () => {
    const clock = new MissionClock(CONFIG);

    expect(clock.advance(16)).toEqual([]);
    expect(clock.remainingMs).toBe(12 * MINUTE - 16);
  });

  it.each([
    0,
    -16,
    Number.NaN,
    Number.POSITIVE_INFINITY,
  ])("takes no time off for a delta of %p", (delta) => {
    const clock = new MissionClock(CONFIG);

    expect(clock.advance(delta)).toEqual([]);
    expect(clock.remainingMs).toBe(12 * MINUTE);
  });

  it("raises an alert once, on the frame that reaches it", () => {
    const clock = new MissionClock(CONFIG);
    clock.advance(6 * MINUTE - 1);
    expect(clock.critical).toBe(false);

    expect(clock.advance(1)).toEqual([
      { type: "alert", remainingMs: 6 * MINUTE },
    ]);
    expect(clock.critical).toBe(true);
    expect(clock.advance(1)).toEqual([]);
  });

  it("raises every alert a long frame skips, the latest first", () => {
    const clock = new MissionClock(CONFIG);

    expect(clock.advance(11 * MINUTE)).toEqual([
      { type: "alert", remainingMs: 6 * MINUTE },
      { type: "alert", remainingMs: 2 * MINUTE },
    ]);
  });

  it("takes alerts in any order", () => {
    const clock = new MissionClock({
      durationMs: CONFIG.durationMs,
      alertsAtMs: [2 * MINUTE, 6 * MINUTE],
    });

    expect(clock.advance(6 * MINUTE)).toEqual([
      { type: "alert", remainingMs: 6 * MINUTE },
    ]);
  });

  it("ignores alerts at or above the start, and at 0", () => {
    const clock = new MissionClock({
      durationMs: CONFIG.durationMs,
      alertsAtMs: [12 * MINUTE, 20 * MINUTE, 0],
    });

    expect(clock.advance(1)).toEqual([]);
    expect(clock.critical).toBe(false);
    expect(clock.advance(12 * MINUTE)).toEqual([{ type: "expired" }]);
  });

  it("expires once, at exactly 0", () => {
    const clock = new MissionClock(CONFIG);
    clock.advance(12 * MINUTE - 1);

    expect(clock.advance(1)).toEqual([{ type: "expired" }]);
    expect(clock.remainingMs).toBe(0);
    expect(clock.expired).toBe(true);
    expect(clock.advance(1000)).toEqual([]);
  });

  it("stops at 0 when a frame runs past it", () => {
    const clock = new MissionClock(CONFIG);

    clock.advance(13 * MINUTE);

    expect(clock.remainingMs).toBe(0);
  });

  it("only expires when the frame that runs out skips alerts", () => {
    const clock = new MissionClock(CONFIG);

    expect(clock.advance(12 * MINUTE)).toEqual([{ type: "expired" }]);
  });

  it("is not critical without alerts", () => {
    const clock = new MissionClock({ durationMs: MINUTE, alertsAtMs: [] });
    clock.advance(MINUTE - 1);

    expect(clock.critical).toBe(false);
  });
});

describe("formatClock", () => {
  it.each([
    [12 * MINUTE, "12:00"],
    [12 * MINUTE - 999, "12:00"],
    [12 * MINUTE - 1000, "11:59"],
    [6 * MINUTE, "06:00"],
    [61_000, "01:01"],
    [1, "00:01"],
    [0, "00:00"],
    [-500, "00:00"],
  ])("shows %p ms as %p", (ms, text) => {
    expect(formatClock(ms)).toBe(text);
  });
});

describe("minutesLeft", () => {
  it.each([
    [6 * MINUTE, 6],
    [2 * MINUTE, 2],
    [2 * MINUTE - 1, 2],
    [0, 0],
  ])("rounds %p ms up to %p minutes", (ms, minutes) => {
    expect(minutesLeft(ms)).toBe(minutes);
  });
});
