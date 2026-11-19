import { z } from "zod";

import {
  answerInBlocks,
  blockPuzzleBaseSchema,
  pieceBaseSchema,
  verdictSchema,
} from "./blockPuzzle";

// Floor 2 of Fase 2: the incomplete shapes. Each vague expression of
// Marli's request is a shape with a missing part, sized by `cut`. Each piece
// carries a fragment of one shape. Similar wording gets a similar fragment,
// and only the exact wording completes its shape.

export const SHAPES = ["square", "triangle", "circle"] as const;
export type ShapeKind = (typeof SHAPES)[number];

/** Share of a shape that is missing, or that a fragment fills. */
const cutSchema = z.number().gt(0).lt(1);

export const ambiguityPuzzleSchema = blockPuzzleBaseSchema
  .extend({
    /** Marli's vague request. Every shape's expression appears in it. */
    request: z.string(),
    shapes: z
      .array(
        z.object({
          shape: z.enum(SHAPES),
          cut: cutSchema,
          /** The vague words of the request that this shape stands for. */
          expression: z.string(),
        }),
      )
      .length(SHAPES.length),
    /** Inside a shape that has no piece yet. */
    dropHint: z.string(),
    /** What Sof-IA says when a shape stays open. */
    mismatch: verdictSchema,
    pieces: z.record(
      z.string(),
      pieceBaseSchema.extend({ shape: z.enum(SHAPES), cut: cutSchema }),
    ),
  })
  .refine(answerInBlocks.check, { message: answerInBlocks.message })
  .refine((c) => new Set(c.shapes.map((s) => s.shape)).size === SHAPES.length, {
    message: "every shape appears once",
  })
  .refine((c) => c.shapes.every((s) => c.request.includes(s.expression)), {
    message: "every expression appears in the request",
  });

export type AmbiguityPuzzleContent = z.infer<typeof ambiguityPuzzleSchema>;

/**
 * How a fragment sits in its gap. `small` leaves part of the gap open, and
 * `large` runs over the shape.
 */
export type ShapeFit = "exact" | "small" | "large" | "empty";

/** Cuts are written with a few decimals, so closer than this is equal. */
const SAME_CUT = 1e-6;

export function fitFragment(
  gapCut: number,
  fragmentCut: number | undefined,
): ShapeFit {
  if (fragmentCut === undefined) return "empty";
  if (Math.abs(fragmentCut - gapCut) < SAME_CUT) return "exact";
  return fragmentCut < gapCut ? "small" : "large";
}

/**
 * How every shape takes the fragment placed on it. The instruction is
 * clear only when the three fragments fit exactly.
 */
export function fitShapes(
  shapes: AmbiguityPuzzleContent["shapes"],
  fragmentCut: (shape: ShapeKind) => number | undefined,
): { fits: Record<ShapeKind, ShapeFit>; clear: boolean } {
  const fits = Object.fromEntries(
    shapes.map((s) => [s.shape, fitFragment(s.cut, fragmentCut(s.shape))]),
  ) as Record<ShapeKind, ShapeFit>;
  return {
    fits,
    clear: shapes.every((s) => fits[s.shape] === "exact"),
  };
}
