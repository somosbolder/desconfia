import posthog from "posthog-js";
import { GameEventType } from "../types/AnalyticsTypes";
import {
  __resetAbandonmentTrackingForTests,
  AnalyticsSystem,
} from "./AnalyticsSystem";

jest.mock("posthog-js", () => ({
  __esModule: true,
  default: { capture: jest.fn() },
}));

function makeScene(currentLevelId = "level_01") {
  const registryValues: Record<string, unknown> = {
    currentLevelId,
    userId: "user-1",
  };
  return {
    registry: { get: (key: string) => registryValues[key] },
    scene: { key: "GameScene" },
  } as unknown as import("phaser").Scene;
}

function sessionEndCalls() {
  return (posthog.capture as jest.Mock).mock.calls.filter(
    ([event]) => event === GameEventType.SESSION_END,
  );
}

function setVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    get: () => state,
  });
}

describe("AnalyticsSystem.track", () => {
  beforeEach(() => {
    (posthog.capture as jest.Mock).mockClear();
  });

  it("captures the event under the GameEventType name", () => {
    const system = new AnalyticsSystem(makeScene());
    system.trackLevelEvent(GameEventType.LEVEL_STARTED, "level_01", {
      attempts: 2,
    });

    expect(posthog.capture).toHaveBeenCalledWith(
      "level.started",
      { levelId: "level_01", attempts: 2 },
      undefined,
    );
  });

  it("sends the game start as a single game.started with the level", () => {
    const system = new AnalyticsSystem(makeScene());
    system.trackGameStarted("level_01", 1);

    expect((posthog.capture as jest.Mock).mock.calls).toEqual([
      ["game.started", { levelId: "level_01", levelNumber: 1 }, undefined],
    ]);
  });

  it("sends the level end as a single level.completed with the time spent", () => {
    const system = new AnalyticsSystem(makeScene());
    const startedAt = "2026-10-21T12:00:00.000Z";
    const completedAt = new Date(startedAt).getTime() + 95_000;

    system.trackLevelCompleted(
      "level_01",
      1,
      { startedAt, totalQuarters: 18, totalStars: 4.5, rating: "ótimo" },
      completedAt,
    );

    expect((posthog.capture as jest.Mock).mock.calls).toEqual([
      [
        "level.completed",
        {
          levelId: "level_01",
          levelNumber: 1,
          score: 18,
          stars: 4.5,
          rating: "ótimo",
          timeSpentMs: 95_000,
        },
        undefined,
      ],
    ]);
  });
});

describe("AnalyticsSystem.setupAbandonmentTracking", () => {
  beforeEach(() => {
    __resetAbandonmentTrackingForTests();
    (posthog.capture as jest.Mock).mockClear();
  });

  it("sends SESSION_END on pagehide with the last level", () => {
    const system = new AnalyticsSystem(makeScene());
    system.setupAbandonmentTracking();

    window.dispatchEvent(new Event("pagehide"));

    expect(posthog.capture).toHaveBeenCalledWith(
      GameEventType.SESSION_END,
      { reason: "pagehide", lastLevelId: "level_01" },
      { transport: "sendBeacon" },
    );
  });

  it("only sends once even if multiple triggers fire", () => {
    const system = new AnalyticsSystem(makeScene());
    system.setupAbandonmentTracking();

    window.dispatchEvent(new Event("pagehide"));
    window.dispatchEvent(new Event("beforeunload"));

    expect(sessionEndCalls()).toHaveLength(1);
  });

  it("installs the listeners at most once across multiple scene instances (per-level restart)", () => {
    const firstSystem = new AnalyticsSystem(makeScene("level_01"));
    firstSystem.setupAbandonmentTracking();

    // Simulates LevelCinematic.ts restarting the GAME scene and
    // constructing a brand-new AnalyticsSystem for level 2. The
    // module-level guard must prevent a second listener set.
    const secondSystem = new AnalyticsSystem(makeScene("level_02"));
    secondSystem.setupAbandonmentTracking();

    window.dispatchEvent(new Event("pagehide"));

    expect(sessionEndCalls()).toHaveLength(1);
  });

  it("does not end the session when the tab is only hidden", () => {
    const system = new AnalyticsSystem(makeScene());
    system.setupAbandonmentTracking();

    setVisibility("hidden");
    document.dispatchEvent(new Event("visibilitychange"));
    setVisibility("visible");

    expect(sessionEndCalls()).toHaveLength(0);
  });
});
