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
  REPAIR_FONTS,
  REPAIR_RADIUS,
  rc,
} from "./repairTokens";
import { HOVER, SHAPE_GLYPH, shapeBody, shapePart } from "./shapes";

/** Pause between two fragments sliding into their gaps, and the time after. */
export const FIT_STEP_MS = 450;
export const FIT_SETTLE_MS = 450;

const SHAPE_PX = 84;

const slideIn = Object.fromEntries(
  (Object.keys(HOVER) as ShapeKind[]).map((shape) => [
    shape,
    keyframes`
      from { transform: translate(${HOVER[shape].x}px, ${HOVER[shape].y}px); }
      to { transform: translate(0, 0); }
    `,
  ]),
) as Record<ShapeKind, ReturnType<typeof keyframes>>;

/** The aid of a piece: its fragment, over the faint outline of its shape. */
export function FragmentGlyph({
  shape,
  cut,
}: {
  shape: ShapeKind;
  cut: number;
}) {
  return (
    <Box
      component="svg"
      viewBox="0 0 100 100"
      aria-hidden
      data-shape={shape}
      data-cut={cut}
      sx={{ display: "block", width: 30, height: 30 }}
    >
      <path
        d={shapeBody(shape, 0.001)}
        fill="none"
        stroke={rc("primary", 0.35)}
        strokeWidth={4}
      />
      <path d={shapePart(shape, cut)} fill={rc("accent")} />
    </Box>
  );
}

function fragmentColor(fit: ShapeFit | null): string {
  if (fit === "exact") return rc("success");
  if (fit === "small" || fit === "large") return rc("destructive", 0.75);
  return rc("accent");
}

/**
 * The puzzle area of floor 2: Marli's request with its vague expressions,
 * and the three shapes that each expression leaves open.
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
  const cutOf = (id: string | undefined) =>
    id === undefined ? undefined : puzzle.pieces[id]?.cut;
  const checked = board.phase !== "idle";
  const animated = board.phase === "running";
  const locked = board.phase === "running" || board.phase === "solved";
  const { fits } = fitShapes(puzzle.shapes, (shape) => cutOf(pieceOn(shape)));
  const dragged = board.dragging ? puzzle.pieces[board.dragging] : undefined;

  return (
    <Box sx={{ display: "grid", gap: 1.25 }}>
      <RequestLine request={puzzle.request} shapes={puzzle.shapes} />
      <DropZone
        id="area"
        label={puzzle.title}
        active={board.dragging !== null && !board.isPlaced(board.dragging)}
        testId="shape-board"
        sx={{
          display: "grid",
          gridTemplateColumns: `repeat(${puzzle.shapes.length}, minmax(0, 1fr))`,
          gap: 1.5,
          p: 0.5,
        }}
      >
        {puzzle.shapes.map((target, i) => {
          const id = pieceOn(target.shape);
          const piece = id ? board.pieces.get(id) : undefined;
          const fragmentCut = cutOf(id);
          const fit = checked ? fits[target.shape] : null;
          const ghostCut =
            dragged?.shape === target.shape && board.dragging !== id
              ? dragged.cut
              : undefined;
          const hover = HOVER[target.shape];
          return (
            <Box
              key={target.shape}
              data-testid={`shape-${target.shape}`}
              data-fit={fit ?? "open"}
              data-piece={id ?? ""}
              sx={{
                display: "grid",
                gridTemplateColumns: `${SHAPE_PX}px minmax(0, 1fr)`,
                alignItems: "center",
                gap: 1,
                p: 0.75,
                borderRadius: REPAIR_RADIUS.md,
                transition: "all 150ms",
                ...(board.cursor === `target:${target.shape}` &&
                  cursorOutline(2)),
              }}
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
                  ...(fit === "exact" &&
                    !animated && {
                      filter: `drop-shadow(0 0 6px ${rc("success")})`,
                    }),
                }}
              >
                <path
                  d={shapeBody(target.shape, target.cut)}
                  fill={rc("primary", 0.16)}
                  stroke={
                    fit === "exact" && !animated ? rc("success") : rc("primary")
                  }
                  strokeWidth={2}
                />
                <path
                  d={shapePart(target.shape, target.cut)}
                  fill={
                    fit === "small" && !animated
                      ? rc("destructive", 0.25)
                      : "none"
                  }
                  stroke={rc("primary", 0.6)}
                  strokeDasharray="4 3"
                  strokeWidth={1.5}
                />
                {ghostCut !== undefined && (
                  <path
                    d={shapePart(target.shape, ghostCut)}
                    fill={rc("accent", 0.35)}
                    style={{
                      transform: `translate(${hover.x}px, ${hover.y}px)`,
                    }}
                  />
                )}
                {fragmentCut !== undefined && (
                  <Box
                    component="path"
                    d={shapePart(target.shape, fragmentCut)}
                    fill={animated ? rc("accent") : fragmentColor(fit)}
                    sx={{
                      transform: checked
                        ? "translate(0, 0)"
                        : `translate(${hover.x}px, ${hover.y}px)`,
                      transition: "transform 200ms",
                      ...(animated && {
                        animation: `${slideIn[target.shape]} ${FIT_STEP_MS}ms ease-in-out ${i * FIT_STEP_MS}ms both`,
                      }),
                      "@media (prefers-reduced-motion: reduce)": {
                        animation: "none",
                        transition: "none",
                      },
                    }}
                  />
                )}
              </Box>
              <Box sx={{ minWidth: 0 }}>
                {piece ? (
                  <PieceChip
                    piece={piece}
                    aid={null}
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
                    sx={{
                      px: 1,
                      py: 0.75,
                      borderRadius: REPAIR_RADIUS.md,
                      border: `1px dashed ${rc("border")}`,
                      color: rc("mutedForeground"),
                      fontSize: "0.75rem",
                    }}
                  >
                    <Box
                      component="span"
                      sx={{
                        ...labelXs,
                        display: "block",
                        fontSize: "0.625rem",
                      }}
                    >
                      {SHAPE_GLYPH[target.shape]} {target.expression}
                    </Box>
                    {dropHint}
                  </Box>
                )}
              </Box>
            </Box>
          );
        })}
      </DropZone>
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
