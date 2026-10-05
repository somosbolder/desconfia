import type { Scene } from "phaser";
import { sendGameEvent } from "../../lib/analyticsApi";
import { type GameEventPayload, GameEventType } from "../types/AnalyticsTypes";

/**
 * Module-level, not per-instance: `LevelCinematic.ts` restarts the GAME
 * scene per level, and a new `AnalyticsSystem` is constructed on every
 * `create()`. Before this guard, `setupAbandonmentTracking()` ran (and
 * attached a `beforeunload` listener) once per level, and the listener was
 * never removed — so listeners accumulated and SESSION_END fired once per
 * level, not once per session.
 */
let abandonmentTrackingInstalled = false;

/** Test-only: resets the module-level installation guard between tests. */
export function __resetAbandonmentTrackingForTests(): void {
  abandonmentTrackingInstalled = false;
}

export class AnalyticsSystem {
  private scene: Scene;

  constructor(scene: Scene) {
    this.scene = scene;
  }

  public track(type: GameEventType, metadata?: Record<string, unknown>) {
    const userId = this.scene.registry.get("userId");

    const payload: GameEventPayload = {
      userId,
      type,
      timestamp: new Date().toISOString(),
      metadata: metadata ?? {},
    };

    sendGameEvent(payload).catch((err) => {
      console.error(`[AnalyticsSystem] Failed to send event ${type}:`, err);
    });
  }

  public trackLevelEvent(
    type:
      | GameEventType.LEVEL_STARTED
      | GameEventType.LEVEL_COMPLETED
      | GameEventType.LEVEL_FAILED,
    levelId: string,
    metadata?: Record<string, unknown>,
  ) {
    this.track(type, {
      levelId,
      ...metadata,
    });
  }

  /**
   * Installs at most once per page load (module guard above). SESSION_END
   * goes out once, on whichever of `pagehide` or `beforeunload` fires first.
   * `beforeunload` alone is unreliable on iOS Safari, so both are wired.
   *
   * Hiding the tab is not wired: switching tabs is not the end of a session.
   * Session duration comes from PostHog's own session tracking.
   *
   * Deliberately does NOT hook Phaser's scene SHUTDOWN event (see
   * Game.ts's SESSION_END capture), which fires on every level transition.
   */
  public setupAbandonmentTracking() {
    if (typeof window === "undefined") return;
    if (abandonmentTrackingInstalled) return;
    abandonmentTrackingInstalled = true;

    let sent = false;

    const finish = (reason: string) => {
      if (sent) return;
      sent = true;

      let levelId: string | undefined;
      try {
        levelId = this.scene.registry.get("currentLevelId");
      } catch {
        // Registry can be unavailable if the owning scene was already
        // destroyed by the time this fires. Non-fatal, just omit it.
      }

      this.track(GameEventType.SESSION_END, { reason, lastLevelId: levelId });
    };

    window.addEventListener("beforeunload", () => finish("browser_close"));
    window.addEventListener("pagehide", () => finish("pagehide"));
  }
}
