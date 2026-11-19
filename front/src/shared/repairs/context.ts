import { z } from "zod";

import {
  answerInBlocks,
  blockPuzzleBaseSchema,
  pieceBaseSchema,
} from "./blockPuzzle";

// Floor 1 of Fase 2: the context gauge. The puzzle itself comes with #299.
export const contextPuzzleSchema = blockPuzzleBaseSchema
  .extend({ pieces: z.record(z.string(), pieceBaseSchema) })
  .refine(answerInBlocks.check, { message: answerInBlocks.message });

export type ContextPuzzleContent = z.infer<typeof contextPuzzleSchema>;
