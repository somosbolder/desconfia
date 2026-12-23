import { z } from "zod";

/**
 * The body of POST /events, version 1 of the event contract.
 *
 * The metadata of each type holds exactly the properties of
 * `front/src/game/types/AnalyticsTypes.ts` and `docs/produto/primeira-fase.md`.
 * Every object is strict, so an unknown key is a 400. Strings are ids with a
 * fixed format, never free text, so no personal data reaches `game_event`.
 *
 * Institution and group are not part of the body. The back reads them from
 * the first-touch cookies.
 */

const levelId = z.string().regex(/^level_\d{2}$/);
const step = z.enum([
  "level",
  "puzzle",
  "prompt",
  "grounding",
  "verification",
  "supervision",
  "context",
  "ambiguity",
  "protocol",
  "boss",
]);
const floor = z.int().min(1).max(4);
const positiveCount = z.int().min(1);
const count = z.int().min(0);
/**
 * The score counts in quarters, so a level can end with 4.75 stars. Every
 * level adds up to 20 quarters, so none ends above 5.
 */
const stars = z.number().min(0).max(5).multipleOf(0.25);
const durationMs = z.int().min(0).max(86_400_000);
const id = z.string().regex(/^[a-z0-9_-]{1,64}$/);
/** An option the player picked, or `target:option` when it goes somewhere. */
const choiceId = z.string().regex(/^[a-z0-9_-]{1,64}(:[a-z0-9_-]{1,64})?$/);
const MAX_CHOICES = 32;

/** A level has no floor. Every other step happens on a floor. */
function requireFloorOutsideLevel(
  metadata: { step: string; floor?: number },
  ctx: z.core.$RefinementCtx,
) {
  if (metadata.step !== "level" && metadata.floor === undefined) {
    ctx.addIssue({
      code: "custom",
      path: ["floor"],
      message: "floor is required when step is not level",
    });
  }
}

const progressionStart = z
  .strictObject({ level_id: levelId, step, floor: floor.optional() })
  .superRefine(requireFloorOutsideLevel);

const progressionAttempt = z.strictObject({
  level_id: levelId,
  step,
  floor,
  attempt: positiveCount,
  is_correct: z.boolean(),
  wrong_item_count: count.optional(),
  choice_ids: z.array(choiceId).max(MAX_CHOICES).optional(),
});

const progressionComplete = z
  .strictObject({
    level_id: levelId,
    step,
    floor: floor.optional(),
    attempt_count: positiveCount.optional(),
    error_count: count.optional(),
    duration_ms: durationMs.optional(),
    score: count.optional(),
    stars: stars.optional(),
    rating: id.optional(),
  })
  .superRefine(requireFloorOutsideLevel);

const clueOpen = z.strictObject({
  level_id: levelId,
  floor,
  clue_id: id,
  open_count: positiveCount,
});

const supervisionSubmit = z.strictObject({
  level_id: levelId,
  floor,
  decision: id,
  is_correct: z.boolean(),
  error_count: count,
});

const tokenCollect = z.strictObject({
  level_id: levelId,
  floor: floor.optional(),
  token_id: id,
  balance: positiveCount,
});

/** Far above what a terminal costs, 3 tokens in both levels. */
const MAX_TOKEN_COST = 100;

const tokenSpend = z
  .strictObject({
    level_id: levelId,
    floor,
    cost: positiveCount.max(MAX_TOKEN_COST),
    spent: count.max(MAX_TOKEN_COST),
    balance: count,
  })
  .refine(({ spent, cost }) => spent <= cost, {
    path: ["spent"],
    message: "spent must not be greater than cost",
  });

const laserHit = z.strictObject({
  level_id: levelId,
  floor: floor.optional(),
  laser_id: id,
  hit_count: positiveCount,
});

const envelope = {
  eventId: z.uuidv4(),
  sessionId: z.uuidv4(),
  schemaVersion: z.literal(1),
  contentVersion: z.string().regex(/^[A-Za-z0-9._-]{1,32}$/),
  timestamp: z.iso.datetime({ offset: true }),
};

export const gameEventBodySchema = z.discriminatedUnion("type", [
  z.strictObject({
    ...envelope,
    type: z.literal("progression_start"),
    metadata: progressionStart,
  }),
  z.strictObject({
    ...envelope,
    type: z.literal("progression_attempt"),
    metadata: progressionAttempt,
  }),
  z.strictObject({
    ...envelope,
    type: z.literal("progression_complete"),
    metadata: progressionComplete,
  }),
  z.strictObject({
    ...envelope,
    type: z.literal("clue_open"),
    metadata: clueOpen,
  }),
  z.strictObject({
    ...envelope,
    type: z.literal("supervision_submit"),
    metadata: supervisionSubmit,
  }),
  z.strictObject({
    ...envelope,
    type: z.literal("token_collect"),
    metadata: tokenCollect,
  }),
  z.strictObject({
    ...envelope,
    type: z.literal("token_spend"),
    metadata: tokenSpend,
  }),
  z.strictObject({
    ...envelope,
    type: z.literal("laser_hit"),
    metadata: laserHit,
  }),
]);

export type GameEventBody = z.infer<typeof gameEventBodySchema>;
