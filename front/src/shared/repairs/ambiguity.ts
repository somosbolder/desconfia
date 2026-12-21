import { z } from "zod";

import {
  answerInBlocks,
  blockAnswerSchema,
  blockPuzzleBaseSchema,
  pieceBaseSchema,
  verdictSchema,
} from "./blockPuzzle";

// Floor 2 of Fase 2: the incomplete shapes. Each vague expression of
// Marli's request is a shape with a missing part, sized by `cut`. Each piece
// carries a fragment of one shape. Similar wording gets a similar fragment,
// and only the exact wording completes its shape. The player may put a piece
// on any shape, and a fragment of another shape never fits.

export const SHAPES = ["square", "triangle", "circle"] as const;
export type ShapeKind = (typeof SHAPES)[number];

/** Share of a shape that is missing, or that a fragment fills. */
const cutSchema = z.number().gt(0).lt(1);

export const ambiguityPuzzleSchema = blockPuzzleBaseSchema
  .extend({
    answer: blockAnswerSchema,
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
    /** Inside a spot that has no piece yet. */
    dropHint: z.string(),
    /** What Sof-IA says when a shape stays open. */
    mismatch: verdictSchema,
    /** What Sof-IA says about a piece on another expression's shape. */
    misplaced: z.string(),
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
 * How a fragment sits in its gap. `small` leaves part of the gap open,
 * `large` runs over the shape, and `other` is a fragment of another shape.
 */
export type ShapeFit = "exact" | "small" | "large" | "other" | "empty";

/** A gap of a shape, or the fragment a piece carries. */
export interface ShapeCut {
  shape: ShapeKind;
  cut: number;
}

/** Cuts are written with a few decimals, so closer than this is equal. */
const SAME_CUT = 1e-6;

export function fitFragment(
  gap: ShapeCut,
  fragment: ShapeCut | undefined,
): ShapeFit {
  if (fragment === undefined) return "empty";
  if (fragment.shape !== gap.shape) return "other";
  if (Math.abs(fragment.cut - gap.cut) < SAME_CUT) return "exact";
  return fragment.cut < gap.cut ? "small" : "large";
}

/**
 * How every shape takes the fragment placed on it. The instruction is
 * clear only when the three fragments fit exactly.
 */
export function fitShapes(
  shapes: AmbiguityPuzzleContent["shapes"],
  fragmentOn: (shape: ShapeKind) => ShapeCut | undefined,
): { fits: Record<ShapeKind, ShapeFit>; clear: boolean } {
  const fits = Object.fromEntries(
    shapes.map((s) => [s.shape, fitFragment(s, fragmentOn(s.shape))]),
  ) as Record<ShapeKind, ShapeFit>;
  return {
    fits,
    clear: shapes.every((s) => fits[s.shape] === "exact"),
  };
}

/** The six orders the three shapes can take on the spots and the shapes row. */
const SHAPE_ORDERS: readonly (readonly ShapeKind[])[] = [
  ["square", "triangle", "circle"],
  ["square", "circle", "triangle"],
  ["triangle", "square", "circle"],
  ["triangle", "circle", "square"],
  ["circle", "square", "triangle"],
  ["circle", "triangle", "square"],
];

/**
 * The shapes in the order of a game session. The first eight hex digits of
 * the session id pick one of the six orders, so a reload keeps the order
 * and a new session may draw another. An id without hex digits keeps the
 * order of the content.
 */
export function shapesInSessionOrder<T extends { shape: ShapeKind }>(
  shapes: readonly T[],
  sessionId: string,
): T[] {
  const seed = Number.parseInt(sessionId.slice(0, 8), 16);
  const index = Number.isNaN(seed) ? 0 : seed % SHAPE_ORDERS.length;
  const order: readonly ShapeKind[] = SHAPE_ORDERS[index] ?? SHAPES;
  return [...shapes].sort(
    (a, b) => order.indexOf(a.shape) - order.indexOf(b.shape),
  );
}
