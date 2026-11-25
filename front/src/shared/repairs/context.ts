import { z } from "zod";

import {
  answerInBlocks,
  blockAnswerSchema,
  blockPuzzleBaseSchema,
  pieceBaseSchema,
  verdictSchema,
} from "./blockPuzzle";

// Floor 1 of Fase 2: the context gauge. Each piece is a bar of `units`. The
// player fills the context window with pieces, and CONFIRMA pours their bars
// into the gauge. Only a window filled to `capacity` solves it: less leaves
// a gap, more spills over.

export const contextPuzzleSchema = blockPuzzleBaseSchema
  .extend({
    answer: blockAnswerSchema,
    /** Size of the context window, in the units of the pieces. */
    capacity: z.number().int().positive(),
    gaugeLabel: z.string(),
    trayLabel: z.string(),
    /** What Sof-IA says when the window is left short. */
    under: verdictSchema,
    /** What Sof-IA says when the window spills over. */
    over: verdictSchema,
    pieces: z.record(
      z.string(),
      pieceBaseSchema.extend({ units: z.number().int().positive() }),
    ),
  })
  .refine(answerInBlocks.check, { message: answerInBlocks.message });

export type ContextPuzzleContent = z.infer<typeof contextPuzzleSchema>;

export type GaugeFill = "exact" | "under" | "over";

/** How far the bars of these pieces fill a window of `capacity` units. */
export function fillGauge(
  units: readonly number[],
  capacity: number,
): { total: number; fill: GaugeFill } {
  const total = units.reduce((sum, u) => sum + u, 0);
  const fill =
    total === capacity ? "exact" : total < capacity ? "under" : "over";
  return { total, fill };
}
