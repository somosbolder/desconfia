"use client";

import { Box } from "@mui/material";
import { keyframes } from "@mui/material/styles";
import type { ReactNode } from "react";

import { type ContextPuzzleContent, fillGauge } from "@/shared/repairs/context";

import { piecesIn } from "./blocks/board";
import { DraggablePiece, DropZone } from "./blocks/dnd";
import type { Board, BoardPiece } from "./blocks/useBlockBoard";
import {
  cursorOutline,
  labelXs,
  pieceColor,
  REPAIR_ANIMATIONS,
  REPAIR_FONTS,
  REPAIR_RADIUS,
  rc,
} from "./repairTokens";

/** The target that holds every piece of the floor 1 puzzle. */
export const TRAY = "tray";
/** Pause between two bars poured into the gauge, and the time after them. */
export const POUR_STEP_MS = 350;
export const POUR_SETTLE_MS = 450;

/**
 * Width of one unit. The bars under the pieces and the gauge share it, so
 * the player can compare them by eye.
 */
const UNIT = "18px";

const GAUGE_HEIGHT = 28;

const pour = keyframes`
  from { transform: scaleX(0); }
  to { transform: scaleX(1); }
`;

const appear = keyframes`
  from { opacity: 0; }
  to { opacity: 1; }
`;

/**
 * The color of a piece. Its place among the puzzle's pieces picks it, so
 * each piece keeps one color wherever it shows.
 */
export function colorOf(puzzle: ContextPuzzleContent, id: string): string {
  return pieceColor(Object.keys(puzzle.pieces).indexOf(id));
}

/** The aid of a piece: a bar as long as the room it takes in the window. */
export function SizeBar({ units, color }: { units: number; color: string }) {
  return (
    <Box
      aria-hidden
      data-units={units}
      data-color={color}
      sx={{
        width: `calc(${UNIT} * ${units})`,
        height: 10,
        borderRadius: "1px",
        bgcolor: color,
      }}
    />
  );
}

/**
 * The puzzle area of floor 1: the tray with the pieces chosen for the
 * window, and the gauge they fill when the player confirms.
 */
export function ContextGauge({
  puzzle,
  board,
  renderAid,
}: {
  puzzle: ContextPuzzleContent;
  board: Board;
  renderAid: (piece: BoardPiece) => ReactNode;
}) {
  const placed = piecesIn(board.placement, TRAY);
  const units = (id: string) => puzzle.pieces[id]?.units ?? 0;
  const { total, fill } = fillGauge(placed.map(units), puzzle.capacity);
  const poured = board.phase !== "idle";
  const animated = board.phase === "running";
  const locked = board.phase === "running" || board.phase === "solved";
  const wrong = new Set(board.phase === "failed" ? board.lastCheck?.wrong : []);
  const afterBars = `${placed.length * POUR_STEP_MS}ms`;

  let offset = 0;
  const segments = placed.map((id, i) => {
    const start = offset;
    offset += units(id);
    return {
      id,
      start,
      size: units(id),
      color: colorOf(puzzle, id),
      delay: `${i * POUR_STEP_MS}ms`,
    };
  });

  return (
    <Box sx={{ display: "grid", gap: 1, overflow: "hidden" }}>
      <DropZone
        id="area"
        label={puzzle.trayLabel}
        active={board.dragging !== null && !board.isPlaced(board.dragging)}
        testId="context-tray"
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-start",
          gap: 0.75,
          minHeight: 48,
          p: 0.75,
          border: `1px dashed ${rc("border")}`,
        }}
      >
        {placed.length === 0 && (
          <Box
            component="p"
            sx={{
              ...labelXs,
              fontFamily: REPAIR_FONTS.sans,
              m: 0,
              alignSelf: "center",
              px: 0.5,
            }}
          >
            {puzzle.trayLabel}
          </Box>
        )}
        {placed.map((id) => {
          const piece = board.pieces.get(id);
          if (!piece) return null;
          return (
            <TrayChip
              key={id}
              piece={piece}
              aid={renderAid(piece)}
              draggable={!locked}
              cursor={board.cursor === `placed:${id}`}
              wrong={wrong.has(id)}
              onClick={() => board.click(`placed:${id}`)}
            />
          );
        })}
      </DropZone>

      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
        <Box
          component="p"
          sx={{
            ...labelXs,
            fontFamily: REPAIR_FONTS.sans,
            m: 0,
            flexShrink: 0,
            fontSize: "0.625rem",
          }}
        >
          {puzzle.gaugeLabel}
        </Box>
        <Box
          data-testid="context-gauge"
          data-fill={poured ? fill : "empty"}
          data-total={poured ? total : 0}
          sx={{
            position: "relative",
            width: `calc(${UNIT} * ${puzzle.capacity})`,
            height: GAUGE_HEIGHT,
            borderRadius: REPAIR_RADIUS.md,
            border: `1px solid ${rc("primary", 0.6)}`,
            bgcolor: rc("background", 0.7),
            transition: "box-shadow 300ms",
            ...(poured &&
              fill === "exact" &&
              !animated && {
                borderColor: rc("success"),
                boxShadow: `0 0 18px -4px ${rc("success")}`,
              }),
          }}
        >
          {poured &&
            segments.map((segment) => (
              <Box
                key={segment.id}
                aria-hidden
                data-testid={`context-segment-${segment.id}`}
                data-color={segment.color}
                sx={{
                  position: "absolute",
                  top: 2,
                  bottom: 2,
                  left: `calc(${UNIT} * ${segment.start})`,
                  width: `calc(${UNIT} * ${segment.size})`,
                  borderRight: `2px solid ${rc("background")}`,
                  bgcolor: segment.color,
                  transformOrigin: "left",
                  ...(animated && {
                    animation: `${pour} ${POUR_STEP_MS}ms ease-out ${segment.delay} both`,
                  }),
                  "@media (prefers-reduced-motion: reduce)": {
                    animation: "none",
                  },
                }}
              />
            ))}
          {poured && fill === "under" && (
            <Box
              aria-hidden
              data-testid="context-gap"
              sx={{
                position: "absolute",
                top: 2,
                bottom: 2,
                left: `calc(${UNIT} * ${total})`,
                right: 2,
                border: `1px dashed ${rc("warning")}`,
                bgcolor: rc("warning", 0.15),
                animation: animated
                  ? `${appear} 200ms ease-out ${afterBars} both`
                  : REPAIR_ANIMATIONS.pulse,
                "@media (prefers-reduced-motion: reduce)": {
                  animation: "none",
                },
              }}
            />
          )}
          {poured && fill === "over" && (
            <Box
              aria-hidden
              data-testid="context-overflow"
              sx={{
                position: "absolute",
                top: -4,
                bottom: -4,
                left: `calc(${UNIT} * ${puzzle.capacity})`,
                width: `calc(${UNIT} * ${total - puzzle.capacity})`,
                borderRadius: `0 ${REPAIR_RADIUS.md} ${REPAIR_RADIUS.md} 0`,
                bgcolor: rc("destructive", 0.35),
                backgroundImage: `repeating-linear-gradient(45deg, ${rc("destructive", 0.7)} 0 6px, transparent 6px 12px)`,
                animation: animated
                  ? `${appear} 200ms ease-out ${afterBars} both`
                  : "none",
                "@media (prefers-reduced-motion: reduce)": {
                  animation: "none",
                },
              }}
            />
          )}
        </Box>
      </Box>
    </Box>
  );
}

/**
 * A piece in the tray: its name and its bar. Its text stays readable in
 * the slot, so the tray holds several pieces on one line.
 */
function TrayChip({
  piece,
  aid,
  draggable,
  cursor,
  wrong,
  onClick,
}: {
  piece: BoardPiece;
  aid: ReactNode;
  draggable: boolean;
  cursor: boolean;
  wrong: boolean;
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
      sx={{
        display: "grid",
        gap: 0.5,
        px: 1,
        py: 0.5,
        border: `1px solid ${wrong ? rc("destructive") : rc("border")}`,
        bgcolor: wrong ? rc("destructive", 0.12) : rc("card"),
        ...(cursor && cursorOutline(2)),
      }}
    >
      <Box
        component="span"
        title={piece.text}
        sx={{
          maxWidth: 220,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
          fontFamily: REPAIR_FONTS.mono,
          fontSize: "0.6875rem",
          color: rc("foreground"),
        }}
      >
        {piece.label ?? piece.text}
      </Box>
      {aid}
    </DraggablePiece>
  );
}
