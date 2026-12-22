"use client";

import { fillGauge } from "@/shared/repairs/context";
import { BlockPuzzlePanel } from "./blocks/BlockPuzzlePanel";
import { piecesIn } from "./blocks/board";
import { blockContent, hasPiece } from "./blocks/content";
import type { BoardPiece } from "./blocks/useBlockBoard";
import { useBlockBoard } from "./blocks/useBlockBoard";
import {
  ContextGauge,
  colorOf,
  POUR_SETTLE_MS,
  POUR_STEP_MS,
  SizeBar,
  TRAY,
} from "./ContextGauge";
import type { RepairPanelProps } from "./types";

/**
 * Floor 1 of Fase 2. The player fills the context window with snippets of
 * the inserted blocks. CONFIRMA pours their bars into the gauge, and only a
 * window filled to the brim solves it: less leaves a gap, more spills over.
 */
export function ContextRepair({
  instanceId,
  content,
  blocks = [],
  onAttempt,
  onFail,
  onSolved,
}: RepairPanelProps) {
  const puzzle = blockContent(content.context, "context");
  const units = (id: string) => puzzle.pieces[id]?.units ?? 0;
  // Piece ids start with their block's id, so the answer's pieces are known
  // even when its block is not inserted.
  const isAnswer = (id: string) => id.startsWith(`${puzzle.answer}.`);
  const answer = Object.keys(puzzle.pieces).filter(isAnswer);

  const board = useBlockBoard({
    instanceId,
    blocks,
    knows: (id) => hasPiece(puzzle.pieces, id),
    targets: {
      ids: [TRAY],
      capacity: Number.POSITIVE_INFINITY,
      route: () => TRAY,
    },
    areaCells: (placement) =>
      piecesIn(placement, TRAY).map((id) => `placed:${id}` as const),
    canConfirm: (placement) => placement.length > 0,
    check: (placement) => {
      const placed = piecesIn(placement, TRAY);
      const { fill } = fillGauge(placed.map(units), puzzle.capacity);
      const wrong = placed.filter((id) => !isAnswer(id));
      const missing = answer.filter((id) => !placed.includes(id));
      return {
        correct: fill === "exact",
        wrongCount: wrong.length + missing.length,
        wrong,
      };
    },
    runMs: (placement) =>
      piecesIn(placement, TRAY).length * POUR_STEP_MS + POUR_SETTLE_MS,
    onAttempt,
    onFail,
    onSolved,
  });

  const renderAid = (piece: BoardPiece) => (
    <SizeBar units={units(piece.id)} color={colorOf(puzzle, piece.id)} />
  );
  const { fill } = fillGauge(
    piecesIn(board.placement, TRAY).map(units),
    puzzle.capacity,
  );

  return (
    <BlockPuzzlePanel
      content={puzzle}
      board={board}
      aiLabel={content.frame.speakers.aiLabel}
      renderAid={renderAid}
      aidPlacement="below"
      areaLabel={puzzle.gaugeLabel}
      area={
        <ContextGauge puzzle={puzzle} board={board} renderAid={renderAid} />
      }
      failure={fill === "over" ? puzzle.over : puzzle.under}
      feedbackOf={(id) => puzzle.pieces[id]?.feedback}
    />
  );
}
