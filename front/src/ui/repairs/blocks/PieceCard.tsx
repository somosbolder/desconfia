"use client";

import { Box } from "@mui/material";
import type { ReactNode } from "react";

import {
  cursorOutline,
  labelXs,
  REPAIR_FONTS,
  REPAIR_RADIUS,
  REPAIR_SHADOWS,
  rc,
} from "../repairTokens";
import { DraggablePiece } from "./dnd";
import type { BoardPiece } from "./useBlockBoard";

/** Where a floor draws its aid: before the text, or under it. */
export type AidPlacement = "start" | "below";

/** States a piece shows, wherever it sits. */
export interface PieceLook {
  cursor?: boolean;
  held?: boolean;
  wrong?: boolean;
  right?: boolean;
}

function lookSx({ cursor, held, wrong, right }: PieceLook) {
  return {
    ...(wrong && {
      borderColor: rc("destructive"),
      bgcolor: rc("destructive", 0.12),
    }),
    ...(right && { borderColor: rc("success"), bgcolor: rc("success", 0.12) }),
    ...(held && {
      transform: "translateY(-2px)",
      boxShadow: REPAIR_SHADOWS.glow,
      ...cursorOutline(2, "accent"),
    }),
    ...(cursor && !held && cursorOutline(2)),
  };
}

/** The face of a piece: its aid, its label and its text. */
export function PieceFace({
  piece,
  aid,
  aidPlacement,
  lines = 2,
}: {
  piece: BoardPiece;
  aid: ReactNode;
  aidPlacement: AidPlacement;
  /** Text lines shown before the cut. */
  lines?: number;
}) {
  return (
    <Box sx={{ display: "flex", gap: 1, alignItems: "flex-start" }}>
      {aid && aidPlacement === "start" && (
        <Box sx={{ flexShrink: 0, pt: 0.25 }}>{aid}</Box>
      )}
      <Box sx={{ minWidth: 0, flex: 1 }}>
        {piece.label && (
          <Box
            component="span"
            sx={{
              ...labelXs,
              display: "block",
              fontSize: "0.625rem",
              color: rc("primary", 0.85),
            }}
          >
            {piece.label}
          </Box>
        )}
        <Box
          component="span"
          title={piece.text}
          sx={{
            display: "-webkit-box",
            WebkitLineClamp: lines,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
            fontSize: "0.8125rem",
            lineHeight: 1.35,
          }}
        >
          {piece.text}
        </Box>
        {aid && aidPlacement === "below" && <Box sx={{ mt: 0.5 }}>{aid}</Box>}
      </Box>
    </Box>
  );
}

const cardSx = {
  display: "block",
  width: "100%",
  textAlign: "left",
  border: "1px solid",
  borderColor: rc("border"),
  bgcolor: rc("card"),
  px: 1.25,
  py: 0.5,
  fontFamily: REPAIR_FONTS.sans,
  color: rc("foreground"),
  transition: "all 150ms",
} as const;

/**
 * A piece in its block's slot. Once placed it leaves the slot: the puzzle
 * area shows it, and a click on its chip brings it back.
 */
export function PieceCard({
  piece,
  aid,
  aidPlacement,
  draggable,
  look,
  onClick,
}: {
  piece: BoardPiece;
  aid: ReactNode;
  aidPlacement: AidPlacement;
  draggable: boolean;
  look: PieceLook;
  onClick: () => void;
}) {
  const name = piece.label ? `${piece.label}: ${piece.text}` : piece.text;
  return (
    <DraggablePiece
      pieceId={piece.id}
      origin="slot"
      label={name}
      draggable={draggable}
      clickable={piece.usable}
      onClick={onClick}
      testId={`piece-${piece.id}`}
      sx={[cardSx, !piece.usable && { opacity: 0.35 }, lookSx(look)]}
    >
      <PieceFace piece={piece} aid={aid} aidPlacement={aidPlacement} />
    </DraggablePiece>
  );
}

/**
 * The room a placed piece leaves in its block. It has the piece's size, so
 * the block keeps its height, and it is hidden: nothing is drawn or read.
 */
export function PieceGap({
  piece,
  aid,
  aidPlacement,
}: {
  piece: BoardPiece;
  aid: ReactNode;
  aidPlacement: AidPlacement;
}) {
  return (
    <Box aria-hidden sx={[cardSx, { visibility: "hidden" }]}>
      <PieceFace piece={piece} aid={aid} aidPlacement={aidPlacement} />
    </Box>
  );
}

/**
 * A piece inside the puzzle area: one line, dragged or clicked back to its
 * slot.
 */
export function PieceChip({
  piece,
  aid,
  aidPlacement,
  draggable,
  look,
  onClick,
}: {
  piece: BoardPiece;
  aid: ReactNode;
  aidPlacement: AidPlacement;
  draggable: boolean;
  look: PieceLook;
  onClick: () => void;
}) {
  return (
    <DraggablePiece
      pieceId={piece.id}
      origin="area"
      label={piece.label ? `${piece.label}: ${piece.text}` : piece.text}
      draggable={draggable}
      clickable={draggable}
      onClick={onClick}
      testId={`placed-${piece.id}`}
      sx={[cardSx, { py: 0.5 }, lookSx(look)]}
    >
      <PieceFace
        piece={piece}
        aid={aid}
        aidPlacement={aidPlacement}
        lines={1}
      />
    </DraggablePiece>
  );
}

/** The piece under the pointer while it is dragged. */
export function PieceOverlay({
  piece,
  aid,
  aidPlacement,
}: {
  piece: BoardPiece;
  aid: ReactNode;
  aidPlacement: AidPlacement;
}) {
  return (
    <Box
      sx={{
        ...cardSx,
        maxWidth: 420,
        borderRadius: REPAIR_RADIUS.md,
        borderColor: rc("primary"),
        boxShadow: REPAIR_SHADOWS.glow,
        transform: "rotate(1.5deg) scale(1.03)",
        cursor: "grabbing",
      }}
    >
      <PieceFace
        piece={piece}
        aid={aid}
        aidPlacement={aidPlacement}
        lines={1}
      />
    </Box>
  );
}
