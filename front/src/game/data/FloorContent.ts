import { z } from "zod";

import { dialogueLineSchema } from "../../shared/dialogue/speakerLine";
import type { FloorRubric } from "../objects/ScoreManager";

// Content of a floor puzzle: what Maria says on the floor and the answer
// her clues point to. A floor without a challenge has no answer. Its terminal
// powers on when the player flips the floor's switch, when the player beats
// the floor's boss, or as soon as Maria hands the mission out when the floor
// has neither. The text lives in
// public/assets/data/levels/<level>/floors/*.json; this file only defines
// the shape. Each line names its speaker and mood, and the dialogue bubble
// cuts its text past MAX_DIALOGUE_LENGTH.

const dialogueLine = dialogueLineSchema;

/** Every switch color, charger mark or chip mark a variant answers. */
export function variantAnswers(variant: {
  answer: string | string[];
}): string[] {
  return typeof variant.answer === "string" ? [variant.answer] : variant.answer;
}

/** Same key for two answers that list the same colors in another order. */
function answerKey(answer: string | string[]): string {
  return [...variantAnswers({ answer })].sort().join("+");
}

export const floorContentSchema = z
  .object({
    floor: z.number().int().positive(),
    /** Tiled name of the placeholder the puzzle powers on, e.g. "PH_1". */
    terminal: z.string().min(1),
    /**
     * Rubric dimension the floor scores. The challenge and the repair are
     * each worth their quarters without errors, one less per error, and at
     * least 1 once done. A floor without a challenge scores only its repair.
     */
    rubric: z.object({
      /** Shown on the result panel. */
      name: z.string().min(1),
      /** What the floor assessed, in one plain line under the name. */
      description: z.string().min(1),
      challengeQuarters: z.number().int().positive().optional(),
      repairQuarters: z.number().int().positive(),
    }),
    /**
     * What the terminal says while it is still off. A pushable terminal
     * takes E to be grabbed instead, so its floor needs none.
     */
    poweredOffLines: z.array(dialogueLine).min(1).optional(),
    /**
     * What Maria says the first time she hands a mission out, before the
     * floor's clues. Only the level's first floor has it.
     */
    intro: z.array(dialogueLine).min(1).optional(),
    /**
     * What Sof-IA says once the level is complete, before the result. Only
     * the level's last floor has it.
     */
    outro: z.array(dialogueLine).min(1).optional(),
    /**
     * What Maria says when a portal refuses the player for carrying one of the
     * floor's chips. A floor with chips needs it.
     */
    carryingPortalLines: z.array(dialogueLine).min(1).optional(),
    /** What Maria says by the terminal once it is on. */
    repairClues: z.array(dialogueLine).min(1).optional(),
    /** What Maria says once the repair is done. */
    repairSolvedClues: z.array(dialogueLine).min(1).optional(),
    /** What a portal up says while the floor's terminal is not repaired. */
    lockedPortalLines: z.array(dialogueLine).min(1).optional(),
    /**
     * AI tokens Sof-IA spends to turn this floor's terminal on, when its
     * switch is flipped or, without one, when the mission starts. The portal
     * up to this floor only takes the player who collected at least this many.
     */
    tokenCost: z.number().int().positive().optional(),
    /**
     * What Sof-IA and Marli say by the portal up while the floor above costs
     * more tokens than the player collected. The list repeats on every
     * refused press.
     */
    tokenPortalLines: z.array(dialogueLine).min(1).optional(),
    /**
     * What Maria says to hand the mission out on a floor without a
     * challenge, in place of a variant's clues. With a switch on the floor,
     * they tell the player to flip it.
     */
    clues: z.array(dialogueLine).min(1).optional(),
    /**
     * What Maria says first by the terminal of a floor without a challenge,
     * once it powers on, before the repair clues. They play once, like a
     * variant's solved clues.
     */
    solvedClues: z.array(dialogueLine).min(1).optional(),
    /**
     * A boss that keeps the terminal off until the player beats it. It
     * shows up once Maria hands the mission out and follows the map's
     * `BossPathPattern` layers. Each switch fires its laser for a moment,
     * one switch at a time, the first one first, and a beam that crosses
     * the boss hits it. Its touch sends the player back to `respawnPoint`.
     * Names are Tiled names.
     */
    boss: z
      .object({
        switches: z
          .array(
            z.object({
              switch: z.string().min(1),
              laser: z.string().min(1),
            }),
          )
          .min(1),
        respawnPoint: z.string().min(1),
      })
      .optional(),
    /**
     * One variant per switch color, charger mark or chip mark. A session
     * draws one of them, and its answer is the right switch, charger or chip.
     * On a switch floor the answer can list colors instead: the terminal
     * powers on only once every switch of the list is on. A floor without
     * variants has no challenge.
     */
    variants: z
      .array(
        z.object({
          answer: z.union([
            z.string().min(1),
            z
              .array(z.string().min(1))
              .min(2)
              .refine((colors) => new Set(colors).size === colors.length, {
                message: "an answer lists each switch color once",
              }),
          ]),
          clues: z.array(dialogueLine).min(1),
          /**
           * What Maria says first by the terminal, once it powers on,
           * before the repair clues.
           */
          solvedClues: z.array(dialogueLine).min(1).optional(),
        }),
      )
      .min(1)
      .optional(),
  })
  .refine(
    (c) =>
      !c.variants ||
      new Set(c.variants.map((v) => answerKey(v.answer))).size ===
        c.variants.length,
    { message: "every variant answer must be unique" },
  )
  .refine((c) => (c.variants === undefined) !== (c.clues === undefined), {
    message: "a floor has either variants or clues",
  })
  .refine((c) => !(c.variants && c.solvedClues), {
    message: "a floor with variants keeps its solved clues in each variant",
  })
  .refine(
    (c) =>
      (c.variants === undefined) === (c.rubric.challengeQuarters === undefined),
    { message: "only a floor with variants scores a challenge, and it must" },
  )
  .refine((c) => !(c.boss && c.variants), {
    message: "a floor with a boss has no variants",
  });

export type FloorContent = z.infer<typeof floorContentSchema>;
export type FloorVariant = NonNullable<FloorContent["variants"]>[number];

/** Whether the floor has a switch or charger to solve before its terminal. */
export function hasChallenge(content: FloorContent): boolean {
  return content.variants !== undefined;
}

/** What the floor is worth, as ScoreManager takes it. */
export function floorRubric(content: FloorContent): FloorRubric {
  return {
    floorIndex: content.floor - 1,
    name: content.rubric.name,
    description: content.rubric.description,
    challengeQuarters: content.rubric.challengeQuarters ?? 0,
    repairQuarters: content.rubric.repairQuarters,
  };
}

/**
 * Validates the raw JSON of a floor puzzle. Returns the issues instead of
 * throwing, so a broken text file disables the puzzle without crashing the
 * level.
 */
export function parseFloorContent(
  raw: unknown,
): { ok: true; content: FloorContent } | { ok: false; errors: string[] } {
  const result = floorContentSchema.safeParse(raw);
  if (result.success) return { ok: true, content: result.data };
  return {
    ok: false,
    errors: result.error.issues.map(
      (issue) => `${issue.path.join(".")} ${issue.message}`,
    ),
  };
}
