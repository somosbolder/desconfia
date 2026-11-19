"use client";

import { fitShapes, type ShapeKind } from "@/shared/repairs/ambiguity";
import { BlockPuzzlePanel } from "./blocks/BlockPuzzlePanel";
import { piecesIn } from "./blocks/board";
import { blockContent, hasPiece } from "./blocks/content";
import type { BoardPiece } from "./blocks/useBlockBoard";
import { useBlockBoard } from "./blocks/useBlockBoard";
import {
  FIT_SETTLE_MS,
  FIT_STEP_MS,
  FragmentGlyph,
  ShapeBoard,
} from "./ShapeBoard";
import type { RepairPanelProps } from "./types";

/**
 * Floor 2 of Fase 2. Each vague expression of Marli's request is a shape
 * with a missing part. Each snippet carries a fragment, which lands on the
 * shape it belongs to. CONFIRMA slides the fragments into their gaps, and
 * only the exact wording closes every shape.
 */
export function AmbiguityRepair({
  instanceId,
  content,
  blocks = [],
  onAttempt,
  onSolved,
}: RepairPanelProps) {
  const puzzle = blockContent(content.ambiguity, "ambiguity");
  const order = puzzle.shapes.map((s) => s.shape);

  const board = useBlockBoard({
    instanceId,
    blocks,
    knows: (id) => hasPiece(puzzle.pieces, id),
    targets: {
      ids: order,
      capacity: 1,
      route: (id) => puzzle.pieces[id]?.shape ?? null,
    },
    areaCells: () => order.map((shape) => `target:${shape}` as const),
    canConfirm: (placement) =>
      order.every((shape) => piecesIn(placement, shape).length === 1),
    check: (placement) => {
      const pieceOn = (shape: ShapeKind) => piecesIn(placement, shape)[0];
      const { fits, clear } = fitShapes(puzzle.shapes, (shape) => {
        const id = pieceOn(shape);
        return id === undefined ? undefined : puzzle.pieces[id]?.cut;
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
    onSolved,
  });

  const renderAid = (piece: BoardPiece) => {
    const fragment = puzzle.pieces[piece.id];
    return fragment ? (
      <FragmentGlyph shape={fragment.shape} cut={fragment.cut} />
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
      feedbackOf={(id) => puzzle.pieces[id]?.feedback}
    />
  );
}
