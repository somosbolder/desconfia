"use client";

import { Box } from "@mui/material";
import { keyframes } from "@mui/material/styles";
import type { ReactNode } from "react";

import {
  type AmbiguityPuzzleContent,
  fitShapes,
  type ShapeFit,
  type ShapeKind,
} from "@/shared/repairs/ambiguity";

import { piecesIn } from "./blocks/board";
import { DropZone } from "./blocks/dnd";
import { PieceChip } from "./blocks/PieceCard";
import type { Board } from "./blocks/useBlockBoard";
import {
  cursorOutline,
  labelXs,
  pieceColor,
  REPAIR_FONTS,
  REPAIR_RADIUS,
  rc,
} from "./repairTokens";
import { HOVER, partBox, SHAPE_GLYPH, shapeBody, shapePart } from "./shapes";

/** Pause between two fragments sliding into their gaps, and the time after. */
export const FIT_STEP_MS = 450;
export const FIT_SETTLE_MS = 450;

const SHAPE_PX = 72;

/** Height above the shape where a fragment starts, coming from its spot. */
const DROP_FROM_Y = -70;

/** Where a fragment of another shape stops, above the gap it cannot enter. */
const REFUSED_Y = -30;

function dropKeyframes(from: { x: number }, to: { x: number; y: number }) {
  return keyframes`
    from { transform: translate(${from.x}px, ${DROP_FROM_Y}px); opacity: 0; }
    30% { opacity: 1; }
    to { transform: translate(${to.x}px, ${to.y}px); opacity: 1; }
  `;
}

const SHAPE_KINDS = Object.keys(HOVER) as ShapeKind[];

/** A fragment of the gap's shape slides all the way in. */
const slideIn = Object.fromEntries(
  SHAPE_KINDS.map((shape) => [
    shape,
    dropKeyframes(HOVER[shape], { x: 0, y: 0 }),
  ]),
) as Record<ShapeKind, ReturnType<typeof keyframes>>;

/** A fragment of another shape stops above the gap. */
const refuse = Object.fromEntries(
  SHAPE_KINDS.map((shape) => [
    shape,
    dropKeyframes(HOVER[shape], { x: HOVER[shape].x, y: REFUSED_Y }),
  ]),
) as Record<ShapeKind, ReturnType<typeof keyframes>>;

/**
 * The color of a piece. Its place among the puzzle's pieces picks it, so
 * each piece keeps one color, from its fragment to the shape it closes.
 */
export function colorOf(puzzle: AmbiguityPuzzleContent, id: string): string {
  return pieceColor(Object.keys(puzzle.pieces).indexOf(id));
}

/** Room around the largest fragment of a shape in its aid. */
const GLYPH_PADDING = 1.15;

/**
 * The side of the aid's view for one shape, in viewBox units: the largest
 * fragment of that shape fills it. Every fragment of a shape shares the
 * scale, so two of them compare by size.
 */
export function fragmentSpan(
  puzzle: AmbiguityPuzzleContent,
  shape: ShapeKind,
): number {
  const sides = Object.values(puzzle.pieces)
    .filter((piece) => piece.shape === shape)
    .map((piece) => {
      const box = partBox(shape, piece.cut);
      return Math.max(box.width, box.height);
    });
  return Math.max(...sides) * GLYPH_PADDING;
}

/** The aid of a piece: its fragment alone, centered and enlarged by `span`. */
export function FragmentGlyph({
  shape,
  cut,
  color,
  span,
}: {
  shape: ShapeKind;
  cut: number;
  color: string;
  span: number;
}) {
  const box = partBox(shape, cut);
  const x = box.x + box.width / 2 - span / 2;
  const y = box.y + box.height / 2 - span / 2;
  return (
    <Box
      component="svg"
      viewBox={`${x} ${y} ${span} ${span}`}
      aria-hidden
      data-shape={shape}
      data-cut={cut}
      data-color={color}
      sx={{ display: "block", width: 30, height: 30 }}
    >
      <path d={shapePart(shape, cut)} fill={color} />
    </Box>
  );
}

/** A fragment keeps its piece's color, unless a check finds it wrong. */
function fragmentColor(fit: ShapeFit | null, color: string): string {
  if (fit === "small" || fit === "large" || fit === "other") {
    return rc("destructive", 0.75);
  }
  return color;
}

/**
 * The puzzle area of floor 2: a spot per shape above Marli's request, the
 * request with its vague expressions, and the three shapes that each
 * expression leaves open. The player puts any snippet on any spot. Only
 * CONFIRMA slides each fragment into the shape under its spot. The shapes
 * are white outlines, and a shape the exact fragment closes fills with the
 * piece's color.
 */
export function ShapeBoard({
  puzzle,
  board,
  dropHint,
}: {
  puzzle: AmbiguityPuzzleContent;
  board: Board;
  dropHint: string;
}) {
  const pieceOn = (shape: ShapeKind) => piecesIn(board.placement, shape)[0];
  const fragmentOf = (id: string | undefined) =>
    id === undefined ? undefined : puzzle.pieces[id];
  const checked = board.phase !== "idle";
  const animated = board.phase === "running";
  const locked = board.phase === "running" || board.phase === "solved";
  const { fits } = fitShapes(puzzle.shapes, (shape) =>
    fragmentOf(pieceOn(shape)),
  );
  const columns = {
    display: "grid",
    gridTemplateColumns: `repeat(${puzzle.shapes.length}, minmax(0, 1fr))`,
    gap: 1.5,
  } as const;

  return (
    <Box sx={{ display: "grid", gap: 1.25 }}>
      <Box sx={columns}>
        {puzzle.shapes.map((target) => {
          const id = pieceOn(target.shape);
          const piece = id ? board.pieces.get(id) : undefined;
          const fragment = fragmentOf(id);
          return (
            <DropZone
              key={target.shape}
              id={`target:${target.shape}`}
              label={target.expression}
              active={
                (board.dragging !== null || board.held !== null) && !locked
              }
              sx={{
                p: 0.5,
                ...(board.cursor === `target:${target.shape}` &&
                  cursorOutline(2)),
              }}
            >
              <Box
                sx={{
                  ...labelXs,
                  display: "block",
                  mb: 0.5,
                  fontSize: "0.625rem",
                  color: rc("warning"),
                }}
              >
                {SHAPE_GLYPH[target.shape]} {target.expression}
              </Box>
              <Box data-testid={`spot-${target.shape}`} data-piece={id ?? ""}>
                {piece ? (
                  <PieceChip
                    piece={piece}
                    aid={
                      fragment ? (
                        <FragmentGlyph
                          shape={fragment.shape}
                          cut={fragment.cut}
                          color={colorOf(puzzle, piece.id)}
                          span={fragmentSpan(puzzle, fragment.shape)}
                        />
                      ) : null
                    }
                    aidPlacement="start"
                    draggable={!locked}
                    look={{
                      wrong:
                        board.phase === "failed" &&
                        fits[target.shape] !== "exact",
                    }}
                    onClick={() => board.click(`target:${target.shape}`)}
                  />
                ) : (
                  <Box
                    onClick={() => board.click(`target:${target.shape}`)}
                    sx={{
                      px: 1,
                      py: 1.25,
                      borderRadius: REPAIR_RADIUS.md,
                      border: `1px dashed ${rc("border")}`,
                      color: rc("mutedForeground"),
                      fontSize: "0.75rem",
                      cursor: board.held ? "pointer" : "default",
                    }}
                  >
                    {dropHint}
                  </Box>
                )}
              </Box>
            </DropZone>
          );
        })}
      </Box>
      <RequestLine request={puzzle.request} shapes={puzzle.shapes} />
      <Box sx={columns}>
        {puzzle.shapes.map((target, i) => {
          const id = pieceOn(target.shape);
          const fragment = checked ? fragmentOf(id) : undefined;
          const color = id === undefined ? undefined : colorOf(puzzle, id);
          const fit = checked ? fits[target.shape] : null;
          const closed = fit === "exact" && !animated && color !== undefined;
          const hover = HOVER[target.shape];
          const enters = fit !== "other";
          return (
            <Box
              key={target.shape}
              data-testid={`shape-${target.shape}`}
              data-fit={fit ?? "open"}
              data-color={closed ? color : ""}
              sx={{ display: "flex", justifyContent: "center" }}
            >
              <Box
                component="svg"
                viewBox="0 0 100 100"
                role="img"
                aria-label={target.expression}
                sx={{
                  display: "block",
                  width: SHAPE_PX,
                  height: SHAPE_PX,
                  overflow: "visible",
                  ...(closed && {
                    filter: `drop-shadow(0 0 6px ${color})`,
                  }),
                }}
              >
                <path
                  d={shapeBody(target.shape, target.cut)}
                  fill={closed ? color : rc("foreground", 0)}
                  stroke={closed ? color : rc("foreground")}
                  strokeWidth={2}
                  style={{ transition: "fill 300ms, stroke 300ms" }}
                />
                <path
                  d={shapePart(target.shape, target.cut)}
                  fill={
                    (fit === "small" || fit === "other") && !animated
                      ? rc("destructive", 0.25)
                      : "none"
                  }
                />
                {fragment && color && (
                  <Box
                    component="path"
                    data-fragment={fragment.shape}
                    d={shapePart(fragment.shape, fragment.cut)}
                    fill={animated ? color : fragmentColor(fit, color)}
                    sx={{
                      transform: enters
                        ? "translate(0, 0)"
                        : `translate(${hover.x}px, ${REFUSED_Y}px)`,
                      ...(animated && {
                        animation: `${enters ? slideIn[target.shape] : refuse[target.shape]} ${FIT_STEP_MS}ms ease-in-out ${i * FIT_STEP_MS}ms both`,
                      }),
                      "@media (prefers-reduced-motion: reduce)": {
                        animation: "none",
                      },
                    }}
                  />
                )}
              </Box>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}

/** The request, with each vague expression marked by its shape. */
function RequestLine({
  request,
  shapes,
}: {
  request: string;
  shapes: AmbiguityPuzzleContent["shapes"];
}) {
  const marks = shapes
    .map((s) => ({ ...s, at: request.indexOf(s.expression) }))
    .filter((s) => s.at >= 0)
    .sort((a, b) => a.at - b.at);
  const parts: ReactNode[] = [];
  let from = 0;
  for (const mark of marks) {
    if (mark.at < from) continue;
    parts.push(request.slice(from, mark.at));
    parts.push(
      <Box
        key={mark.shape}
        component="mark"
        sx={{
          px: 0.5,
          borderRadius: REPAIR_RADIUS.sm,
          bgcolor: rc("warning", 0.18),
          color: rc("warning"),
          fontWeight: 600,
        }}
      >
        {mark.expression}{" "}
        <Box component="span" aria-hidden sx={{ fontSize: "0.75em" }}>
          {SHAPE_GLYPH[mark.shape]}
        </Box>
      </Box>,
    );
    from = mark.at + mark.expression.length;
  }
  parts.push(request.slice(from));
  return (
    <Box
      component="p"
      data-testid="ambiguity-request"
      sx={{
        m: 0,
        fontFamily: REPAIR_FONTS.mono,
        fontSize: "0.875rem",
        lineHeight: 1.6,
        color: rc("foreground"),
      }}
    >
      {parts}
    </Box>
  );
}
