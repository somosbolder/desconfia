import {
  BOSS_PHASES,
  BOSS_STEP,
  PHASE_CHALLENGES,
} from "./dashboard.constants";

// SQL of the dashboard metrics. Every query starts from the `scoped` CTE, so
// no query can read another institution's events. The one exception is the
// overall side of `GET /dashboard/benchmark`, whose `scoped` CTE comes from
// `overallScopeCte` and reads every institution. Those queries return only
// counts, never a slug. Values always go in as parameters:
//
//   $1 institutionSlug, from the access token
//   $2 first day and $3 last day, YYYY-MM-DD, both inclusive
//   $4 time zone of those days
//   $5 phase (level_id) or null
//   $6 groupSlug or null, only in the queries filtered by group
//
// The step and type names below are constants of the event contract, never
// request input.

/** Every phase and step the dashboard reads, as SQL pairs. */
const PHASE_STEPS = [
  ...Object.entries(PHASE_CHALLENGES).flatMap(([phase, list]) =>
    list.map(({ step }) => [phase, step]),
  ),
  ...BOSS_PHASES.map((phase) => [phase, BOSS_STEP]),
]
  .map(([phase, step]) => `('${phase}', '${step}')`)
  .join(", ");

/** The steps of `per_player` that are not challenges. */
const NOT_CHALLENGES = `'level', '${BOSS_STEP}'`;

/**
 * Events of the institution in the period, phase and, optionally, group.
 * `withOwn` adds the `own` column of `overallScopeCte`, always true here.
 */
export function scopeCte(withGroup: boolean, withOwn = false): string {
  return `scoped AS (
    SELECT "userId", "sessionId", "type", "timestamp", "createdAt", "eventId",
           "groupSlug", "metadata"${withOwn ? `, true AS "own"` : ""}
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
 * - own, only with `withOwn`: some event of the player belongs to the
 *   institution in $1
 *
 * Events without a player id are left out, since they cannot be counted as
 * a unique player.
 */
function perPlayerCte(withOwn: boolean): string {
  return `
  per_player AS (
    SELECT "metadata"->>'level_id' AS "phase",
           "metadata"->>'step' AS "step",
           "userId" AS "player",
           ${withOwn ? `bool_or("own") AS "own",` : ""}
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
       AND ("metadata"->>'step' = 'level'
            OR ("metadata"->>'level_id', "metadata"->>'step')
               IN (${PHASE_STEPS}))
     GROUP BY 1, 2, 3
  )`;
}

const PER_PLAYER_CTE = perPlayerCte(false);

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
       WHERE "step" NOT IN (${NOT_CHALLENGES})
       GROUP BY "player"
    ) AS players`;

/**
 * The game never spends more than the cost. The casts are `numeric`, because
 * one number too big for an `int` would fail the whole transaction.
 */
const VALID_SPEND = `"type" = 'token_spend'
                AND ("metadata"->>'spent')::numeric
                    <= ("metadata"->>'cost')::numeric`;

/**
 * AI tokens per phase. `collected` counts each token of the map once per
 * player, so playing the phase again adds nothing. `spent` and `fullCost`
 * read the player's earliest spend, when Sof-IA turns the terminal on.
 * Each side has its own players: those who collected and those who spent.
 */
export const TOKENS_SQL = `
  WITH ${scopeCte(true)},
  token_player AS (
    SELECT "metadata"->>'level_id' AS "phase",
           "userId" AS "player",
           count(DISTINCT "metadata"->>'token_id')
             FILTER (WHERE "type" = 'token_collect') AS "collected",
           (array_agg(("metadata"->>'spent')::numeric
                      ORDER BY "timestamp", "eventId")
              FILTER (WHERE ${VALID_SPEND}))[1] AS "spent",
           (array_agg(("metadata"->>'cost')::numeric
                      ORDER BY "timestamp", "eventId")
              FILTER (WHERE ${VALID_SPEND}))[1] AS "cost"
      FROM scoped
     WHERE "type" IN ('token_collect', 'token_spend')
     GROUP BY 1, 2
  )
  SELECT "phase",
         count(*) FILTER (WHERE "collected" > 0)::int AS "collectors",
         (avg("collected") FILTER (WHERE "collected" > 0))::float8
           AS "avgCollected",
         count("spent")::int AS "spenders",
         avg("spent")::float8 AS "avgSpent",
         count(*) FILTER (WHERE "spent" >= "cost")::int AS "fullCost"
    FROM token_player
   GROUP BY "phase"
   ORDER BY "phase"`;

/**
 * Events of every player in the period and phase, with or without an
 * institution, for the overall side of the benchmark (#388). Has no group
 * filter, since groups exist only inside one institution. `own` marks the
 * events of the institution in $1, so the service can count the players
 * from outside it. It is the only scope of the module without the
 * `"institutionSlug" = $1` filter, and its queries never select a slug.
 */
export function overallScopeCte(): string {
  return `scoped AS (
    SELECT "userId", "sessionId", "type", "timestamp", "createdAt", "eventId",
           "metadata",
           coalesce("institutionSlug" = $1, false) AS "own"
      FROM "game_event"
     WHERE "timestamp" >= ($2::date)::timestamp AT TIME ZONE $4
       AND "timestamp" < ($3::date + 1)::timestamp AT TIME ZONE $4
       AND ($5::varchar IS NULL OR "metadata"->>'level_id' = $5)
  )`;
}

/**
 * Players in the overall scope, and how many of them have no event of the
 * institution in $1. A player with events in and out of it counts as its own.
 */
export const BENCHMARK_OVERALL_SAMPLE_SQL = `
  WITH ${overallScopeCte()}
  SELECT count(*)::int AS "players",
         count(*) FILTER (WHERE NOT "own")::int AS "outsidePlayers"
    FROM (
      SELECT "userId", bool_or("own") AS "own"
        FROM scoped
       GROUP BY "userId"
    ) AS players`;

/**
 * Attempts per challenge for the benchmark, over the players who started the
 * challenge. The buckets split those with at least one attempt by how many
 * attempts they made: 1, 2, 3 and 4 or more.
 */
function benchmarkStepsSql(scope: string): string {
  return `
  WITH ${scope}, ${perPlayerCte(true)}
  SELECT "phase", "step",
         count(*) FILTER (WHERE "started")::int AS "started",
         count(*) FILTER (WHERE "started" AND NOT "own")::int
           AS "outsideStarted",
         count(*) FILTER (WHERE "started" AND "attempts" >= 1)::int
           AS "attempted",
         count(*) FILTER (WHERE "started" AND "attempts" >= 1 AND "firstCorrect")::int
           AS "firstTryCorrect",
         count(*) FILTER (WHERE "started" AND "attempts" >= 2)::int
           AS "playersWithRetry",
         count(*) FILTER (WHERE "started" AND "attempts" = 1)::int AS "attempts1",
         count(*) FILTER (WHERE "started" AND "attempts" = 2)::int AS "attempts2",
         count(*) FILTER (WHERE "started" AND "attempts" = 3)::int AS "attempts3",
         count(*) FILTER (WHERE "started" AND "attempts" >= 4)::int AS "attempts4"
    FROM per_player
   WHERE "step" NOT IN (${NOT_CHALLENGES})
   GROUP BY "phase", "step"
   ORDER BY "phase", "step"`;
}

/** The institution side, with the group filter. */
export const BENCHMARK_INSTITUTION_STEPS_SQL = benchmarkStepsSql(
  scopeCte(true, true),
);

/** The overall side, every player in the period and phase. */
export const BENCHMARK_OVERALL_STEPS_SQL = benchmarkStepsSql(overallScopeCte());
