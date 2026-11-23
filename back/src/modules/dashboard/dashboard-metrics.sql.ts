import { CHALLENGE_STEPS } from "./dashboard.constants";

// SQL of the dashboard metrics. Every query starts from the `scoped` CTE, so
// no query can read another institution's events. Values always go in as
// parameters:
//
//   $1 institutionSlug, from the access token
//   $2 first day and $3 last day, YYYY-MM-DD, both inclusive
//   $4 time zone of those days
//   $5 phase (level_id) or null
//   $6 groupSlug or null, only in the queries filtered by group
//
// The step and type names below are constants of the event contract, never
// request input.

const STEPS = ["level", ...CHALLENGE_STEPS].map((s) => `'${s}'`).join(", ");

/** Events of the institution in the period, phase and, optionally, group. */
export function scopeCte(withGroup: boolean): string {
  return `scoped AS (
    SELECT "userId", "sessionId", "type", "timestamp", "createdAt", "eventId",
           "groupSlug", "metadata"
      FROM "game_event"
     WHERE "institutionSlug" = $1
       AND "timestamp" >= ($2::date)::timestamp AT TIME ZONE $4
       AND "timestamp" < ($3::date + 1)::timestamp AT TIME ZONE $4
       AND ($5::varchar IS NULL OR "metadata"->>'level_id' = $5)
       ${withGroup ? `AND ($6::varchar IS NULL OR "groupSlug" = $6)` : ""}
  )`;
}

/** Sample size and the most recent event of the scope. */
export const SAMPLE_SQL = `
  WITH ${scopeCte(true)}
  SELECT count(DISTINCT "userId")::int AS "players",
         count(DISTINCT "sessionId")::int AS "sessions",
         -- When the back last received an event, not the client clock.
         -- "createdAt" has no time zone and the database writes it in UTC.
         max("createdAt" AT TIME ZONE 'UTC') AS "lastEventAt"
    FROM scoped`;

/**
 * Groups with events in the period and phase, for the group filter. Ignores
 * the group filter itself, so the list does not shrink to the chosen group.
 */
export const GROUPS_SQL = `
  WITH ${scopeCte(false)}
  SELECT "groupSlug", count(DISTINCT "userId")::int AS "players"
    FROM scoped
   GROUP BY "groupSlug"
   ORDER BY "groupSlug"`;

/**
 * One row per player, phase and step, from the progression events.
 *
 * - started, completed: the player has a progression_start or a
 *   progression_complete for that step
 * - attempts: progression_attempt rows. A resent event is stored once,
 *   because eventId is unique, so each row is one attempt
 * - firstCorrect: is_correct of the player's earliest attempt numbered 1
 * - durationMs: duration_ms of the player's earliest completion that has one
 *
 * Events without a player id are left out, since they cannot be counted as
 * a unique player.
 */
const PER_PLAYER_CTE = `
  per_player AS (
    SELECT "metadata"->>'level_id' AS "phase",
           "metadata"->>'step' AS "step",
           "userId" AS "player",
           bool_or("type" = 'progression_start') AS "started",
           bool_or("type" = 'progression_complete') AS "completed",
           count(*) FILTER (WHERE "type" = 'progression_attempt')::int
             AS "attempts",
           (array_agg("metadata"->'is_correct' = 'true'::jsonb
                      ORDER BY "timestamp", "eventId")
              FILTER (WHERE "type" = 'progression_attempt'
                        AND "metadata"->>'attempt' = '1'))[1]
             AS "firstCorrect",
           ((array_agg("metadata"->'duration_ms' ORDER BY "timestamp", "eventId")
              FILTER (WHERE "type" = 'progression_complete'
                        AND jsonb_typeof("metadata"->'duration_ms') = 'number'))[1]
           )::float8 AS "durationMs"
      FROM scoped
     WHERE "type" IN ('progression_start', 'progression_attempt',
                      'progression_complete')
       AND "metadata"->>'step' IN (${STEPS})
     GROUP BY 1, 2, 3
  )`;

/**
 * Metrics per phase and step. Every count is restricted to the players who
 * started that step in the scope, the denominator of its rates, so a rate
 * never goes above 1 when a player started before the period began.
 */
export const STEPS_SQL = `
  WITH ${scopeCte(true)}, ${PER_PLAYER_CTE}
  SELECT "phase", "step",
         count(*) FILTER (WHERE "started")::int AS "started",
         count(*) FILTER (WHERE "started" AND "completed")::int AS "completed",
         count(*) FILTER (WHERE "started" AND "attempts" >= 2)::int
           AS "playersWithRetry",
         coalesce(sum(greatest("attempts" - 1, 0)) FILTER (WHERE "started"), 0)::int
           AS "totalRetries",
         count(*) FILTER (WHERE "started" AND "attempts" >= 1)::int
           AS "attempted",
         count(*) FILTER (WHERE "started" AND "attempts" >= 1 AND "firstCorrect")::int
           AS "firstTryCorrect",
         (avg("attempts") FILTER (WHERE "started" AND "attempts" >= 1))::float8
           AS "avgAttempts",
         percentile_cont(0.5) WITHIN GROUP (ORDER BY "attempts")
           FILTER (WHERE "started" AND "attempts" >= 1) AS "medianAttempts",
         percentile_cont(0.5) WITHIN GROUP (ORDER BY "durationMs")
           FILTER (WHERE "started" AND "completed") AS "medianDurationMs"
    FROM per_player
   GROUP BY "phase", "step"
   ORDER BY "phase", "step"`;

/**
 * Players who started some challenge, and those among them with 2+ attempts
 * in a challenge they started.
 */
export const SUMMARY_SQL = `
  WITH ${scopeCte(true)}, ${PER_PLAYER_CTE}
  SELECT count(*) FILTER (WHERE "startedAny")::int AS "startedChallenge",
         count(*) FILTER (WHERE "retriedAny")::int AS "playersWithRetry"
    FROM (
      SELECT "player",
             bool_or("started") AS "startedAny",
             bool_or("started" AND "attempts" >= 2) AS "retriedAny"
        FROM per_player
       WHERE "step" <> 'level'
       GROUP BY "player"
    ) AS players`;
