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
 * A piece in its block's slot. Once in the puzzle it stays as a dashed
 * outline, and a click brings it back.
 */
export function PieceCard({
  piece,
  aid,
  aidPlacement,
  placed,
  placedLabel,
  draggable,
  look,
  onClick,
}: {
  piece: BoardPiece;
  aid: ReactNode;
  aidPlacement: AidPlacement;
  placed: boolean;
  placedLabel: string;
  draggable: boolean;
  look: PieceLook;
  onClick: () => void;
}) {
  const name = piece.label ? `${piece.label}: ${piece.text}` : piece.text;
  return (
    <DraggablePiece
      pieceId={piece.id}
      origin="slot"
      label={placed ? `${name} (${placedLabel})` : name}
      draggable={draggable && !placed}
      clickable={piece.usable}
      onClick={onClick}
      testId={`piece-${piece.id}`}
      sx={[
        cardSx,
        placed && {
          borderStyle: "dashed",
          bgcolor: "transparent",
          opacity: 0.5,
        },
        !piece.usable && { opacity: 0.35 },
        lookSx(look),
      ]}
    >
      <Box sx={{ position: "relative" }}>
        <PieceFace piece={piece} aid={aid} aidPlacement={aidPlacement} />
        {placed && (
          <Box
            component="span"
            aria-hidden
            sx={{
              ...labelXs,
              position: "absolute",
              top: 0,
              right: 0,
              fontSize: "0.5625rem",
              color: rc("primary"),
            }}
          >
            {placedLabel}
          </Box>
        )}
      </Box>
    </DraggablePiece>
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
