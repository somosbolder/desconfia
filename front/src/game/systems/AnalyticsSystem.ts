import posthog from "posthog-js";
import { createId } from "@/lib/createId";
import { type GameEventMetadata, sendGameEvent } from "@/lib/gameEventsApi";
import { claimOncePerSession, getGameSessionId } from "@/lib/gameSession";
import {
  type ClueOpen,
  GameEventType,
  type LaserHit,
  type ProgressionAttempt,
  type ProgressionComplete,
  type ProgressionWhere,
  type SupervisionSubmit,
  type TokenCollect,
} from "../types/AnalyticsTypes";

/**
 * Version of the game content the events refer to. Change it when the
 * content of a phase changes in a way the dashboard must tell apart.
 */
export const CONTENT_VERSION = "fase1-2026.11";

/** Version of the event body the API takes. */
const SCHEMA_VERSION = 1;

/** Properties the API takes only as ids: `^[a-z0-9_-]{1,64}$`. */
const ID_PROPERTIES = new Set(["clue_id", "decision", "rating", "laser_id"]);
const MAX_DURATION_MS = 86_400_000;

/**
 * Turns a value into an id the API takes. The Tiled spot names are in
 * upper case and the rating has accents, as in `HS_1_P` and `ótimo`.
 */
export function toEventId(value: string): string {
  const id = value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "_")
    .slice(0, 64);
  return id || "unknown";
}

function toMetadata(properties: Record<string, unknown>): GameEventMetadata {
  const metadata: GameEventMetadata = {};
  for (const [key, value] of Object.entries(properties)) {
    if (value === undefined || value === null) continue;
    if (ID_PROPERTIES.has(key)) {
      metadata[key] = toEventId(String(value));
    } else if (key === "duration_ms") {
      // The API refuses a duration over a day, so a longer one goes without it.
      const duration = Math.round(Number(value));
      if (duration >= 0 && duration <= MAX_DURATION_MS) {
        metadata[key] = duration;
      }
    } else if (
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean"
    ) {
      metadata[key] = value;
    }
  }
  return metadata;
}

function track(type: GameEventType, properties: Record<string, unknown>) {
  // PostHog stays for technical diagnosis, like replays and funnels.
  posthog.capture(type, properties);
  sendGameEvent({
    eventId: createId(),
    sessionId: getGameSessionId(),
    type,
    schemaVersion: SCHEMA_VERSION,
    contentVersion: CONTENT_VERSION,
    timestamp: new Date().toISOString(),
    metadata: toMetadata(properties),
  });
}

/** The start and the completion of a phase go out once per game session. */
function firstInSession(type: GameEventType, where: ProgressionWhere) {
  if (where.step !== "level") return true;
  return claimOncePerSession(`${type}:${where.level_id}`);
}

/**
 * The only place the game sends events. Each event goes to the DesconfIA
 * API, which feeds the dashboard, and to PostHog, which records the session,
 * page views, clicks on the React panels and errors on its own.
 *
 * Properties hold ids and counts, never what the player typed.
 */
export const analytics = {
  /** A level, a floor puzzle or a repair starts. Send it once per step. */
  start(where: ProgressionWhere) {
    if (!firstInSession(GameEventType.PROGRESSION_START, where)) return;
    track(GameEventType.PROGRESSION_START, { ...where });
  },

  /** One try at a puzzle or a repair. */
  attempt(where: ProgressionWhere, result: ProgressionAttempt) {
    track(GameEventType.PROGRESSION_ATTEMPT, { ...where, ...result });
  },

  /** A level, a floor puzzle or a repair is done. Send it once per step. */
  complete(where: ProgressionWhere, result: ProgressionComplete = {}) {
    if (!firstInSession(GameEventType.PROGRESSION_COMPLETE, where)) return;
    track(GameEventType.PROGRESSION_COMPLETE, { ...where, ...result });
  },

  /** A talk with Maria on a floor, which counts as asking for a clue. */
  clueOpen(properties: ClueOpen) {
    track(GameEventType.CLUE_OPEN, { ...properties });
  },

  /** The player's decision in the supervision repair. */
  supervisionSubmit(properties: SupervisionSubmit) {
    track(GameEventType.SUPERVISION_SUBMIT, { ...properties });
  },

  /** Marli picked an AI token up on the map. */
  tokenCollect(properties: TokenCollect) {
    posthog.capture(GameEventType.TOKEN_COLLECT, { ...properties });
  },

  /** A laser hit Marli, who respawns. */
  laserHit(properties: LaserHit) {
    track(GameEventType.LASER_HIT, { ...properties });
  },
};
