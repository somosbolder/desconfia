import { z } from "zod";

import { headerSchema } from "./header";

// The Fase 2 block terminals. Each one reads the context blocks the player
// inserted and turns their snippets into the pieces of its puzzle. The text
// of a snippet lives in context_blocks.json. The terminal's JSON adds what
// its puzzle needs per piece, keyed by the snippet id.

/** How many inserted blocks a block terminal reads at once. */
export const REPAIR_BLOCK_SLOTS = 2;

export const blockPuzzleLabelsSchema = z.object({
  /** Heading of the inserted blocks. */
  blocks: z.string(),
  /** An empty slot. */
  emptySlot: z.string(),
  /** What Sof-IA says while no block is inserted. */
  noBlocks: z.string(),
  /** Under a block this terminal cannot read, such as one from another floor. */
  foreignBlock: z.string(),
  /** On a snippet that is already in the puzzle. */
  placed: z.string(),
  confirm: z.string(),
  /** Why CONFIRMA is still off. */
  confirmDisabledHint: z.string(),
  /** The button after a solve. It closes the terminal. */
  conclude: z.string(),
});

/** What Sof-IA says after a check. */
export const verdictSchema = z.object({ title: z.string(), body: z.string() });

export type Verdict = z.infer<typeof verdictSchema>;

export const blockPuzzleBaseSchema = headerSchema.extend({
  controls: z.string(),
  /** The floor's three blocks, by id in context_blocks.json. */
  blocks: z.array(z.string()).length(3),
  labels: blockPuzzleLabelsSchema,
  success: verdictSchema,
});

export type BlockPuzzleBase = z.infer<typeof blockPuzzleBaseSchema>;

/** What any piece may carry: why it does not belong in the answer. */
export const pieceBaseSchema = z.object({ feedback: z.string().optional() });

/** The one block whose snippets solve the puzzle. */
export const blockAnswerSchema = z.string();

export const answerInBlocks = {
  check: (c: { blocks: string[]; answer: string }) =>
    c.blocks.includes(c.answer),
  message: "answer must be one of blocks",
} as const;
