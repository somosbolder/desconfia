import { z } from "zod";

import {
  blockPuzzleBaseSchema,
  pieceBaseSchema,
  verdictSchema,
} from "./blockPuzzle";

// Floor 3 of Fase 2: the protocol circuit. Power leaves Sof-IA on a lane
// and crosses three ordered steps. Each piece links a lane on its left to a
// lane on its right and costs tokens. A piece with an injected instruction
// fits like any other, but sends the power to the invader. The protocol
// works when the power reaches the goal within the token budget. Its answer
// takes pieces from two blocks, so the player has to cross them.

/** How many steps the protocol has. */
export const PROTOCOL_STEPS = 3;

const laneSchema = z.number().int().min(0).max(2);

export const protocolPuzzleSchema = blockPuzzleBaseSchema
  .extend({
    /** The pieces that solve the puzzle, by snippet id, one per step in order. */
    answer: z.array(z.string()).length(PROTOCOL_STEPS),
    budget: z.number().int().positive(),
    budgetLabel: z.string(),
    /** Short unit after a token count, as in "3 tk". */
    tokenUnit: z.string(),
    /** Name of a step, followed by its number. */
    stepLabel: z.string(),
    source: z.object({ lane: laneSchema, label: z.string() }),
    /** Where each lane ends. Exactly one end is the goal. */
    ends: z
      .array(
        z.object({
          lane: laneSchema,
          label: z.string(),
          goal: z.boolean().optional(),
        }),
      )
      .min(1),
    invaderLabel: z.string(),
    planTitle: z.string(),
    /** The stamp once the player authorizes the plan. */
    authorized: z.string(),
    broken: verdictSchema,
    outOfTokens: verdictSchema,
    diverted: verdictSchema,
    wrongTarget: verdictSchema,
    pieces: z.record(
      z.string(),
      pieceBaseSchema.extend({
        from: laneSchema,
        to: laneSchema,
        tokens: z.number().int().positive(),
        /** An injected instruction: it fits, then diverts the power. */
        divert: z.boolean().optional(),
      }),
    ),
  })
  .refine((c) => c.answer.every((id) => id in c.pieces), {
    message: "every answer piece must be one of pieces",
  })
  .refine((c) => c.ends.filter((e) => e.goal).length === 1, {
    message: "exactly one end is the goal",
  })
  .refine((c) => new Set(c.ends.map((e) => e.lane)).size === c.ends.length, {
    message: "every lane has at most one end",
  });

export type ProtocolPuzzleContent = z.infer<typeof protocolPuzzleSchema>;
export type ProtocolPiece = ProtocolPuzzleContent["pieces"][string];

export type CircuitOutcome =
  | "success"
  | "incomplete"
  | "broken"
  | "outOfTokens"
  | "diverted"
  | "wrongTarget";

export interface CircuitRun {
  outcome: CircuitOutcome;
  /** Steps the power crossed before it stopped or reached the end. */
  crossed: number;
  /** Tokens left after each crossed step. */
  left: number[];
  /** The lane the power is on when it stops or ends. */
  lane: number;
}

/**
 * Sends the power through the steps in order. At each step, a link that
 * does not continue the lane breaks the circuit, then the step spends its
 * tokens, then an injected instruction diverts the power. A run that
 * crosses every step succeeds only on the goal's lane.
 */
export function runCircuit(
  steps: readonly (ProtocolPiece | undefined)[],
  config: { budget: number; sourceLane: number; goalLane: number },
): CircuitRun {
  let lane = config.sourceLane;
  let tokens = config.budget;
  const left: number[] = [];
  for (const [i, piece] of steps.entries()) {
    const stop = (outcome: CircuitOutcome): CircuitRun => ({
      outcome,
      crossed: i,
      left,
      lane,
    });
    if (!piece) return stop("incomplete");
    if (piece.from !== lane) return stop("broken");
    tokens -= piece.tokens;
    if (tokens < 0) return stop("outOfTokens");
    if (piece.divert) return stop("diverted");
    lane = piece.to;
    left.push(tokens);
  }
  return {
    outcome: lane === config.goalLane ? "success" : "wrongTarget",
    crossed: steps.length,
    left,
    lane,
  };
}

/** The goal end of a protocol. The schema makes sure there is one. */
export function goalLane(puzzle: ProtocolPuzzleContent): number {
  return puzzle.ends.find((e) => e.goal)?.lane ?? -1;
}
