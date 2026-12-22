"use client";

import { useMemo } from "react";
import { getGameSessionId } from "@/lib/gameSession";
import {
  fitShapes,
  type ShapeKind,
  shapesInSessionOrder,
} from "@/shared/repairs/ambiguity";
import { BlockPuzzlePanel } from "./blocks/BlockPuzzlePanel";
import { piecesIn, targetOf } from "./blocks/board";
import { blockContent, hasPiece } from "./blocks/content";
import type { BoardPiece } from "./blocks/useBlockBoard";
import { useBlockBoard } from "./blocks/useBlockBoard";
import {
  colorOf,
  FIT_SETTLE_MS,
  FIT_STEP_MS,
  FragmentGlyph,
  fragmentSpan,
  ShapeBoard,
} from "./ShapeBoard";
import type { RepairPanelProps } from "./types";

/**
 * Floor 2 of Fase 2. Each vague expression of Marli's request is a shape
 * with a missing part. Each snippet carries a fragment. The player puts a
 * snippet on any of the spots above the request, one per shape. CONFIRMA
 * slides each fragment into the shape under its spot, and only the exact
 * wording closes every shape.
 */
export function AmbiguityRepair({
  instanceId,
  content,
  blocks = [],
  onAttempt,
  onFail,
  onSolved,
}: RepairPanelProps) {
  const authored = blockContent(content.ambiguity, "ambiguity");
  // The session draws the order of the spots and shapes, and the keyboard
  // walks them in that order too.
  const puzzle = useMemo(
    () => ({
      ...authored,
      shapes: shapesInSessionOrder(authored.shapes, getGameSessionId()),
    }),
    [authored],
  );
  const order = puzzle.shapes.map((s) => s.shape);

  const board = useBlockBoard({
    instanceId,
    blocks,
    knows: (id) => hasPiece(puzzle.pieces, id),
    targets: { ids: order, capacity: 1 },
    areaCells: () => order.map((shape) => `target:${shape}` as const),
    canConfirm: (placement) =>
      order.every((shape) => piecesIn(placement, shape).length === 1),
    check: (placement) => {
      const pieceOn = (shape: ShapeKind) => piecesIn(placement, shape)[0];
      const { fits, clear } = fitShapes(puzzle.shapes, (shape) => {
        const id = pieceOn(shape);
        return id === undefined ? undefined : puzzle.pieces[id];
      });
      const wrong = order
        .filter((shape) => fits[shape] !== "exact")
        .flatMap((shape) => {
          const id = pieceOn(shape);
          return id === undefined ? [] : [id];
        });
      return { correct: clear, wrongCount: wrong.length, wrong };
    },
    runMs: () => order.length * FIT_STEP_MS + FIT_SETTLE_MS,
    onAttempt,
    onFail,
    onSolved,
  });

  const renderAid = (piece: BoardPiece) => {
    const fragment = puzzle.pieces[piece.id];
    return fragment ? (
      <FragmentGlyph
        shape={fragment.shape}
        cut={fragment.cut}
        color={colorOf(puzzle, piece.id)}
        span={fragmentSpan(puzzle, fragment.shape)}
      />
    ) : null;
  };

  return (
    <BlockPuzzlePanel
      content={puzzle}
      board={board}
      aiLabel={content.frame.speakers.aiLabel}
      renderAid={renderAid}
      aidPlacement="start"
      areaLabel={puzzle.title}
      area={
        <ShapeBoard puzzle={puzzle} board={board} dropHint={puzzle.dropHint} />
      }
      failure={puzzle.mismatch}
      feedbackOf={(id) => {
        const piece = puzzle.pieces[id];
        return piece && targetOf(board.placement, id) !== piece.shape
          ? puzzle.misplaced
          : piece?.feedback;
      }}
    />
  );
}
