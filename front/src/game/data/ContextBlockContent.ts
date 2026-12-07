import { z } from "zod";

// Context blocks of a level: what Marli finds on each floor and carries in
// her backpack. The text lives in
// public/assets/data/levels/<level>/context_blocks.json; this file only
// defines the shape. Where each block rests comes from the map, in
// systems/contextBlockSpots.ts.

const snippetSchema = z.object({
  /** Stable key, unique in the level, as `<blockId>.<slug>`. */
  id: z.string().min(1),
  /** Short name over the text, like a file name. */
  label: z.string().min(1).optional(),
  text: z.string().min(1),
});

const contextBlockSchema = z.object({
  /** The id a `ContextBlock` object of the map names in its `block` property. */
  id: z.string().min(1),
  title: z.string().min(1),
  /** The label the player compares, shown near the block and in the backpack. */
  date: z.string().min(1),
  theme: z.string().min(1),
  weight: z.number().int().positive(),
  /**
   * What the block says, read in the backpack before dropping it. The
   * repair terminals turn each snippet into a piece of their puzzle.
   */
  snippets: z.array(snippetSchema).default([]),
  /** Where the snippets come from, under them in the backpack. */
  source: z.string().min(1).optional(),
});

export const contextBlocksSchema = z
  .object({
    blocks: z.array(contextBlockSchema).min(1),
  })
  .refine((c) => new Set(c.blocks.map((b) => b.id)).size === c.blocks.length, {
    message: "every block id must be unique",
  })
  .refine(
    (c) => {
      const ids = c.blocks.flatMap((b) => b.snippets.map((s) => s.id));
      return new Set(ids).size === ids.length;
    },
    { message: "every snippet id must be unique in the level" },
  );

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
