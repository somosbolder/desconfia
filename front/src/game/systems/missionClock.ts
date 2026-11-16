// The countdown of a timed level, without Phaser. The Game scene decides
// when the clock runs and feeds it the frame's delta. The clock only counts,
// says when it crosses an alert and when it runs out.

const MS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;

export interface MissionClockConfig {
  /** Time on the clock when the level starts, in ms. */
  durationMs: number;
  /** Remaining times that raise a critical-time alert, in ms. */
  alertsAtMs: readonly number[];
}

export type MissionClockEvent =
  | { type: "alert"; remainingMs: number }
  | { type: "expired" };

export class MissionClock {
  private remaining: number;
  /** Alerts not raised yet, from the latest to the earliest. */
  private pendingAlerts: number[];
  private readonly criticalAtMs: number | null;

  constructor(config: MissionClockConfig) {
    this.remaining = Math.max(0, config.durationMs);
    // An alert at or above the start would fire on the first frame.
    this.pendingAlerts = config.alertsAtMs
      .filter((at) => at > 0 && at < this.remaining)
      .sort((a, b) => b - a);
    this.criticalAtMs = this.pendingAlerts[0] ?? null;
  }

  get remainingMs(): number {
    return this.remaining;
  }

  get expired(): boolean {
    return this.remaining === 0;
  }

  /** Whether the clock reached its first alert. False without alerts. */
  get critical(): boolean {
    return this.criticalAtMs !== null && this.remaining <= this.criticalAtMs;
  }

  /**
   * Takes `deltaMs` off the clock and returns what happened, in order. A
   * delta that is not a positive number counts as no time. Once expired,
   * the clock stays at 0 and returns nothing.
   */
  advance(deltaMs: number): MissionClockEvent[] {
    if (this.expired || !(deltaMs > 0) || !Number.isFinite(deltaMs)) return [];

    this.remaining = Math.max(0, this.remaining - deltaMs);
    const events: MissionClockEvent[] = [];
    while (
      this.pendingAlerts.length > 0 &&
      this.remaining <= this.pendingAlerts[0]
    ) {
      const at = this.pendingAlerts.shift() as number;
      // Time running out on the same frame says so, not that it is low.
      if (this.remaining > 0) events.push({ type: "alert", remainingMs: at });
    }
    if (this.remaining === 0) events.push({ type: "expired" });
    return events;
  }
}

/**
 * The remaining time as mm:ss, rounded up, so the clock reads 00:00 only
 * once time is out and starts on the full duration.
 */
export function formatClock(remainingMs: number): string {
  const totalSeconds = clockSeconds(remainingMs);
  const minutes = Math.floor(totalSeconds / SECONDS_PER_MINUTE);
  const seconds = totalSeconds % SECONDS_PER_MINUTE;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

/** The seconds the clock shows, rounded up. */
export function clockSeconds(remainingMs: number): number {
  return Math.max(0, Math.ceil(remainingMs / MS_PER_SECOND));
}

/** Whole minutes left, rounded up, for the alert text. */
export function minutesLeft(remainingMs: number): number {
  return Math.ceil(
    Math.max(0, remainingMs) / (MS_PER_SECOND * SECONDS_PER_MINUTE),
  );
}
