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
  type TokenSpend,
} from "../types/AnalyticsTypes";

/**
 * Version of the content of the whole game, one for every phase. Change it
 * when the content of any phase changes in a way the dashboard must tell
 * apart.
 */
export const CONTENT_VERSION = "2026.12";

/** Version of the event body the API takes. */
const SCHEMA_VERSION = 1;

/** Properties the API takes only as ids: `^[a-z0-9_-]{1,64}$`. */
const ID_PROPERTIES = new Set([
  "clue_id",
  "decision",
  "rating",
  "laser_id",
  "token_id",
]);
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

/** An option id, or `target:option`, each side as an id the API takes. */
function toChoiceId(value: string): string {
  return value.split(":", 2).map(toEventId).join(":");
}

function toMetadata(properties: Record<string, unknown>): GameEventMetadata {
  const metadata: GameEventMetadata = {};
  for (const [key, value] of Object.entries(properties)) {
    if (value === undefined || value === null) continue;
    if (key === "choice_ids" && Array.isArray(value)) {
      metadata[key] = value.map((choice) => toChoiceId(String(choice)));
    } else if (ID_PROPERTIES.has(key)) {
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

/** Sends an event only to the API. Every new event goes only there. */
function send(type: GameEventType, properties: Record<string, unknown>) {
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

/** Sends an event to the API and to PostHog. */
function track(type: GameEventType, properties: Record<string, unknown>) {
  // PostHog stays for technical diagnosis, like replays and funnels.
  // It takes no new properties, so the picked options go only to the API.
  const { choice_ids: _choices, ...known } = properties;
  posthog.capture(type, known);
  send(type, properties);
}

/**
 * Sends a progression event. The boss's go only to the API, because they
 * came after PostHog stopped taking new events.
 */
function progression(
  type: GameEventType,
  where: ProgressionWhere,
  result: ProgressionAttempt | ProgressionComplete = {},
) {
  if (where.step === "boss") send(type, { ...where, ...result });
  else track(type, { ...where, ...result });
}

/** The start and the completion of a phase go out once per game session. */
function firstInSession(type: GameEventType, where: ProgressionWhere) {
  if (where.step !== "level") return true;
  return claimOncePerSession(`${type}:${where.level_id}`);
}

/**
 * The only place the game sends events. Each event goes to the DesconfIA
 * API, which feeds the dashboard. The events older than the boss's also go
 * to PostHog, which records the session, page views, clicks on the React
 * panels and errors on its own.
 *
 * Properties hold ids and counts, never what the player typed.
 */
export const analytics = {
  /**
   * A level, a floor puzzle, a repair or a boss fight starts. Send it once
   * per step.
   */
  start(where: ProgressionWhere) {
    if (!firstInSession(GameEventType.PROGRESSION_START, where)) return;
    progression(GameEventType.PROGRESSION_START, where);
  },

  /** One try at a puzzle or a repair. */
  attempt(where: ProgressionWhere, result: ProgressionAttempt) {
    progression(GameEventType.PROGRESSION_ATTEMPT, where, result);
  },

  /**
   * A level, a floor puzzle, a repair or a boss fight is done. Send it once
   * per step.
   */
  complete(where: ProgressionWhere, result: ProgressionComplete = {}) {
    if (!firstInSession(GameEventType.PROGRESSION_COMPLETE, where)) return;
    progression(GameEventType.PROGRESSION_COMPLETE, where, result);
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
    track(GameEventType.TOKEN_COLLECT, { ...properties });
  },

  /** Sof-IA spent AI tokens to turn a terminal on. */
  tokenSpend(properties: TokenSpend) {
    send(GameEventType.TOKEN_SPEND, { ...properties });
  },

  /** A laser hit Marli, who respawns. */
  laserHit(properties: LaserHit) {
    track(GameEventType.LASER_HIT, { ...properties });
  },
};
