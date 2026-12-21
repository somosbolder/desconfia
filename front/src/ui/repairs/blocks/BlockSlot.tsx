"use client";

import { Box } from "@mui/material";
import type { ReactNode } from "react";

import type { BlockPuzzleBase } from "@/shared/repairs/blockPuzzle";

import { labelXs, REPAIR_FONTS, REPAIR_RADIUS, rc } from "../repairTokens";
import { type AidPlacement, PieceCard, PieceGap } from "./PieceCard";
import type { Board, BoardPiece, BoardSlot } from "./useBlockBoard";

const TAB_PX = 8;

/**
 * One inserted block, in the folder look of the backpack: its label on
 * top and its snippets as pieces. Without a block, the slot is a dashed
 * frame.
 */
export function BlockSlot({
  slot,
  board,
  labels,
  renderAid,
  aidPlacement,
}: {
  slot: BoardSlot | null;
  board: Board;
  labels: BlockPuzzleBase["labels"];
  renderAid: (piece: BoardPiece) => ReactNode;
  aidPlacement: AidPlacement;
}) {
  if (!slot) {
    return (
      <Box
        aria-label={labels.emptySlot}
        sx={{
          display: "grid",
          placeItems: "center",
          minHeight: 96,
          borderRadius: REPAIR_RADIUS.md,
          border: `2px dashed ${rc("border")}`,
          color: rc("mutedForeground"),
          fontSize: "0.8125rem",
        }}
      >
        {labels.emptySlot}
      </Box>
    );
  }

  const { block, pieces } = slot;
  const usable = pieces.some((p) => p.usable);
  const locked = board.phase === "running" || board.phase === "solved";
  const meta = [block.date, block.theme, block.source]
    .filter((part): part is string => Boolean(part))
    .join(" · ");

  return (
    <Box
      component="section"
      aria-label={block.title}
      sx={{
        position: "relative",
        mt: `${TAB_PX}px`,
        p: 1,
        borderRadius: `0 ${REPAIR_RADIUS.md} ${REPAIR_RADIUS.md} ${REPAIR_RADIUS.md}`,
        border: `1px solid ${rc("primary", 0.45)}`,
        bgcolor: rc("card", 0.6),
        // The folder's tab, on top of its left edge.
        "&::before": {
          content: '""',
          position: "absolute",
          top: -TAB_PX - 1,
          left: -1,
          width: "38%",
          height: TAB_PX,
          bgcolor: rc("primary", 0.45),
          borderRadius: `${REPAIR_RADIUS.md} ${REPAIR_RADIUS.md} 0 0`,
        },
      }}
    >
      <Box component="header" sx={{ mb: 0.75 }}>
        <Box
          sx={{
            display: "flex",
            alignItems: "baseline",
            justifyContent: "space-between",
            gap: 1,
          }}
        >
          <Box
            component="h4"
            sx={{
              m: 0,
              minWidth: 0,
              fontFamily: REPAIR_FONTS.display,
              fontSize: "0.875rem",
              fontWeight: 700,
              color: rc("primary"),
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {block.title}
          </Box>
          <Box
            component="p"
            sx={{
              ...labelXs,
              m: 0,
              flexShrink: 0,
              fontSize: "0.625rem",
              letterSpacing: "0.08em",
            }}
          >
            {meta}
          </Box>
        </Box>
        {!usable && (
          <Box
            component="p"
            sx={{ m: 0, mt: 0.5, fontSize: "0.75rem", color: rc("warning") }}
          >
            {labels.foreignBlock}
          </Box>
        )}
      </Box>
      <Box
        component="ul"
        sx={{ m: 0, p: 0, listStyle: "none", display: "grid", gap: 0.5 }}
      >
        {pieces.map((piece) => {
          const aid = piece.usable ? renderAid(piece) : null;
          return (
            <li key={piece.id}>
              {board.isPlaced(piece.id) ? (
                <PieceGap piece={piece} aid={aid} aidPlacement={aidPlacement} />
              ) : (
                <PieceCard
                  piece={piece}
                  aid={aid}
                  aidPlacement={aidPlacement}
                  draggable={piece.usable && !locked}
                  look={{
                    cursor: board.cursor === `piece:${piece.id}`,
                    held: board.held === piece.id,
                  }}
                  onClick={() => board.click(`piece:${piece.id}`)}
                />
              )}
            </li>
          );
        })}
      </Box>
    </Box>
  );
}
