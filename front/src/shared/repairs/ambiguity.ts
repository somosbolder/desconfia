import { z } from "zod";

import {
  answerInBlocks,
  blockPuzzleBaseSchema,
  pieceBaseSchema,
} from "./blockPuzzle";

// Floor 2 of Fase 2: the incomplete shapes. The puzzle itself comes with #300.
export const ambiguityPuzzleSchema = blockPuzzleBaseSchema
  .extend({ pieces: z.record(z.string(), pieceBaseSchema) })
  .refine(answerInBlocks.check, { message: answerInBlocks.message });

export type AmbiguityPuzzleContent = z.infer<typeof ambiguityPuzzleSchema>;
