import { sendGameEvent } from "../../lib/analyticsApi";
import { GameEventType } from "../types/AnalyticsTypes";
import {
  __resetAbandonmentTrackingForTests,
  AnalyticsSystem,
} from "./AnalyticsSystem";

jest.mock("../../lib/analyticsApi", () => ({
  sendGameEvent: jest.fn().mockResolvedValue(true),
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
  return (sendGameEvent as jest.Mock).mock.calls.filter(
    ([payload]) => payload.type === GameEventType.SESSION_END,
  );
}

function setVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    get: () => state,
  });
}

describe("AnalyticsSystem.setupAbandonmentTracking", () => {
  beforeEach(() => {
    __resetAbandonmentTrackingForTests();
    (sendGameEvent as jest.Mock).mockClear();
  });

  it("sends SESSION_END on pagehide with the last level", () => {
    const system = new AnalyticsSystem(makeScene());
    system.setupAbandonmentTracking();

    window.dispatchEvent(new Event("pagehide"));

    expect(sendGameEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        type: GameEventType.SESSION_END,
        metadata: { reason: "pagehide", lastLevelId: "level_01" },
      }),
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
