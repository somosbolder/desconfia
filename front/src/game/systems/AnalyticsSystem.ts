import posthog from "posthog-js";
import {
  type ClueOpen,
  GameEventType,
  type ProgressionAttempt,
  type ProgressionComplete,
  type ProgressionWhere,
  type SupervisionSubmit,
} from "../types/AnalyticsTypes";

/**
 * The only place the game sends events to PostHog. PostHog stamps the
 * time, the session and the player, and records the session, page views,
 * clicks on the React panels and errors on its own.
 *
 * Properties hold ids and counts, never what the player typed.
 */
export const analytics = {
  /** A level, a floor puzzle or a repair starts. Send it once per step. */
  start(where: ProgressionWhere) {
    posthog.capture(GameEventType.PROGRESSION_START, { ...where });
  },

  /** One try at a puzzle or a repair. */
  attempt(where: ProgressionWhere, result: ProgressionAttempt) {
    posthog.capture(GameEventType.PROGRESSION_ATTEMPT, {
      ...where,
      ...result,
    });
  },

  /** A level, a floor puzzle or a repair is done. Send it once per step. */
  complete(where: ProgressionWhere, result: ProgressionComplete = {}) {
    posthog.capture(GameEventType.PROGRESSION_COMPLETE, {
      ...where,
      ...result,
    });
  },

  /** A talk with Maria on a floor, which counts as asking for a clue. */
  clueOpen(properties: ClueOpen) {
    posthog.capture(GameEventType.CLUE_OPEN, { ...properties });
  },

  /** The player's decision in the supervision repair. */
  supervisionSubmit(properties: SupervisionSubmit) {
    posthog.capture(GameEventType.SUPERVISION_SUBMIT, { ...properties });
  },
};
