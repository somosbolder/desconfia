import { z } from "zod";

import {
  answerInBlocks,
  blockPuzzleBaseSchema,
  pieceBaseSchema,
} from "./blockPuzzle";

// Floor 3 of Fase 2: the protocol circuit. The puzzle itself comes with #301.
export const protocolPuzzleSchema = blockPuzzleBaseSchema
  .extend({ pieces: z.record(z.string(), pieceBaseSchema) })
  .refine(answerInBlocks.check, { message: answerInBlocks.message });

export type ProtocolPuzzleContent = z.infer<typeof protocolPuzzleSchema>;
