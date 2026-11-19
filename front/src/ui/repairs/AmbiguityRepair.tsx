"use client";

import { BlockPuzzlePanel } from "./blocks/BlockPuzzlePanel";
import { blockContent, hasPiece } from "./blocks/content";
import { useBlockBoard } from "./blocks/useBlockBoard";
import type { RepairPanelProps } from "./types";

// Placeholder until #300, the incomplete shapes arrives: the inserted blocks show, and the
// puzzle area waits for its puzzle.
export function AmbiguityRepair({
  instanceId,
  content,
  blocks = [],
  onAttempt,
  onSolved,
}: RepairPanelProps) {
  const puzzle = blockContent(content.ambiguity, "ambiguity");
  const board = useBlockBoard({
    instanceId,
    blocks,
    knows: (id) => hasPiece(puzzle.pieces, id),
    targets: { ids: [], capacity: 0 },
    areaCells: () => [],
    canConfirm: () => false,
    check: () => ({ correct: false, wrongCount: 0, wrong: [] }),
    runMs: () => 0,
    onAttempt,
    onSolved,
  });
  return (
    <BlockPuzzlePanel
      content={puzzle}
      board={board}
      aiLabel={content.frame.speakers.aiLabel}
      renderAid={() => null}
      aidPlacement="start"
      areaLabel={puzzle.title}
      area={null}
      failure={null}
      feedbackOf={(id) => puzzle.pieces[id]?.feedback}
    />
  );
}
