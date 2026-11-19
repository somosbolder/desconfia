import { z } from "zod";

// Context blocks of a level: what Marli finds on each floor and carries in
// her backpack. The text lives in
// public/assets/data/levels/<level>/context_blocks.json; this file only
// defines the shape.

const contextBlockSchema = z.object({
  id: z.string().min(1),
  /** Where the block rests, in Tiled pixels: its center and its bottom. */
  x: z.number(),
  y: z.number(),
  title: z.string().min(1),
  /** The label the player compares, shown near the block and in the backpack. */
  date: z.string().min(1),
  theme: z.string().min(1),
  weight: z.number().int().positive(),
  /** What the block says, read in the backpack before dropping it. */
  snippets: z.array(z.string().min(1)).default([]),
  /** Where the snippets come from, under them in the backpack. */
  source: z.string().min(1).optional(),
});

export const contextBlocksSchema = z
  .object({
    blocks: z.array(contextBlockSchema).min(1),
  })
  .refine((c) => new Set(c.blocks.map((b) => b.id)).size === c.blocks.length, {
    message: "every block id must be unique",
  });

export type ContextBlocksContent = z.infer<typeof contextBlocksSchema>;
export type ContextBlockData = ContextBlocksContent["blocks"][number];

/**
 * Validates the raw JSON of a level's context blocks. Returns the issues
 * instead of throwing, so a broken text file leaves the level without
 * blocks instead of crashing it.
 */
export function parseContextBlocks(
  raw: unknown,
):
  | { ok: true; content: ContextBlocksContent }
  | { ok: false; errors: string[] } {
  const result = contextBlocksSchema.safeParse(raw);
  if (result.success) return { ok: true, content: result.data };
  return {
    ok: false,
    errors: result.error.issues.map(
      (issue) => `${issue.path.join(".")} ${issue.message}`,
    ),
  };
}
