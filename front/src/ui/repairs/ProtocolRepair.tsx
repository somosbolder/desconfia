"use client";

import { useEffect, useRef, useState } from "react";

import {
  goalLane,
  PROTOCOL_STEPS,
  runCircuit,
} from "@/shared/repairs/protocol";
import { BlockPuzzlePanel } from "./blocks/BlockPuzzlePanel";
import { type Placement, piecesIn } from "./blocks/board";
import { blockContent, hasPiece } from "./blocks/content";
import type { BoardPiece } from "./blocks/useBlockBoard";
import { useBlockBoard } from "./blocks/useBlockBoard";
import {
  ConnectorGlyph,
  colorOf,
  FLOW_SETTLE_MS,
  FLOW_STEP_MS,
  ProtocolCircuit,
} from "./ProtocolCircuit";
import type { RepairPanelProps } from "./types";

/** Target ids of the steps, in the order the power crosses them. */
const STEPS = Array.from({ length: PROTOCOL_STEPS }, (_, i) => String(i));

/** How long the authorized stamp shows before the terminal closes. */
const AUTHORIZE_MS = 1200;

/**
 * Floor 3 of Fase 2, the boss. The player builds the recovery protocol in
 * three steps, from Sof-IA to the hospitals, within a token budget. CONFIRMA
 * sends the power through. A broken link, an empty budget or an injected
 * instruction stops it. A working plan still waits for the player to
 * authorize it.
 */
export function ProtocolRepair({
  instanceId,
  content,
  blocks = [],
  onAttempt,
  onFail,
  onSolved,
}: RepairPanelProps) {
  const puzzle = blockContent(content.protocol, "protocol");
  const config = {
    budget: puzzle.budget,
    sourceLane: puzzle.source.lane,
    goalLane: goalLane(puzzle),
  };
  const run = (placement: Placement) =>
    runCircuit(
      STEPS.map((step) => {
        const id = piecesIn(placement, step)[0];
        return id === undefined ? undefined : puzzle.pieces[id];
      }),
      config,
    );

  const [authorized, setAuthorized] = useState(false);
  const authorizedRef = useRef(false);
  const timer = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  const board = useBlockBoard({
    instanceId,
    blocks,
    knows: (id) => hasPiece(puzzle.pieces, id),
    targets: { ids: STEPS, capacity: 1 },
    areaCells: () => STEPS.map((step) => `target:${step}` as const),
    canConfirm: (placement) =>
      STEPS.every((step) => piecesIn(placement, step).length === 1),
    check: (placement) => {
      const placed = STEPS.map((step) => piecesIn(placement, step)[0]);
      const wrong = placed.filter(
        (id): id is string => id !== undefined && !puzzle.answer.includes(id),
      );
      return {
        correct: run(placement).outcome === "success",
        wrongCount: placed.filter((id, i) => id !== puzzle.answer[i]).length,
        wrong,
      };
    },
    runMs: (placement) =>
      (Math.min(run(placement).crossed, STEPS.length) + 1) * FLOW_STEP_MS +
      FLOW_SETTLE_MS,
    onAttempt,
    onFail,
    // AUTORIZAR is the human approval: the stamp shows, then the terminal
    // closes.
    authorize: true,
    onSolved: () => {
      if (authorizedRef.current) return;
      authorizedRef.current = true;
      setAuthorized(true);
      timer.current = window.setTimeout(() => {
        timer.current = null;
        onSolved();
      }, AUTHORIZE_MS);
    },
  });

  const current = run(board.placement);
  const failure = {
    success: null,
    incomplete: null,
    broken: puzzle.broken,
    outOfTokens: puzzle.outOfTokens,
    diverted: puzzle.diverted,
    wrongTarget: puzzle.wrongTarget,
  }[current.outcome];

  const renderAid = (piece: BoardPiece) => {
    const link = puzzle.pieces[piece.id];
    return link ? (
      <ConnectorGlyph
        piece={link}
        unit={puzzle.tokenUnit}
        color={colorOf(puzzle, piece.id)}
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
        <ProtocolCircuit
          puzzle={puzzle}
          board={board}
          run={current}
          steps={STEPS}
          authorized={authorized}
        />
      }
      failure={failure}
      feedbackOf={(id) => puzzle.pieces[id]?.feedback}
      sansLabels
    />
  );
}
