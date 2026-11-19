"use client";

import { Box } from "@mui/material";
import { keyframes } from "@mui/material/styles";
import type { ReactNode } from "react";

import type {
  CircuitRun,
  ProtocolPiece,
  ProtocolPuzzleContent,
} from "@/shared/repairs/protocol";

import { piecesIn } from "./blocks/board";
import { DraggablePiece, DropZone } from "./blocks/dnd";
import type { Board, BoardPiece } from "./blocks/useBlockBoard";
import {
  cursorOutline,
  labelXs,
  REPAIR_ANIMATIONS,
  REPAIR_FONTS,
  REPAIR_RADIUS,
  rc,
} from "./repairTokens";

/** Time the power takes to cross one column, and the pause after it ends. */
export const FLOW_STEP_MS = 500;
export const FLOW_SETTLE_MS = 400;

/** Height of the three lanes, in px and in the units of the lane drawings. */
const LANES_PX = 60;
const LANE_Y = [10, 30, 50] as const;
const VIEWBOX = `0 0 100 ${LANES_PX}`;
const TOKEN_PX = 12;

// The power reaches a step: its link lights up.
const flow = keyframes`
  from { opacity: 0.2; }
  to { opacity: 1; }
`;

const laneY = (lane: number) => LANE_Y[lane] ?? LANE_Y[0];

/** A curve from a lane on the left edge to a lane on the right edge. */
function linkPath(from: number, to: number): string {
  const y1 = laneY(from);
  const y2 = laneY(to);
  return `M 0 ${y1} C 50 ${y1}, 50 ${y2}, 100 ${y2}`;
}

/** The aid of a piece: its link between lanes and what it costs. */
export function ConnectorGlyph({
  piece,
  unit,
}: {
  piece: ProtocolPiece;
  unit: string;
}) {
  return (
    <Box
      data-link={`${piece.from}-${piece.to}`}
      data-tokens={piece.tokens}
      sx={{ display: "flex", alignItems: "center", gap: 0.5 }}
    >
      <Box
        component="svg"
        viewBox={VIEWBOX}
        preserveAspectRatio="none"
        aria-hidden
        sx={{ display: "block", width: 34, height: 26 }}
      >
        {LANE_Y.map((y) => (
          <g key={y} stroke={rc("primary", 0.35)} strokeWidth={6}>
            <line x1={0} y1={y} x2={14} y2={y} />
            <line x1={86} y1={y} x2={100} y2={y} />
          </g>
        ))}
        <path
          d={linkPath(piece.from, piece.to)}
          fill="none"
          stroke={rc("accent")}
          strokeWidth={2.5}
          vectorEffect="non-scaling-stroke"
        />
      </Box>
      <TokenChip tokens={piece.tokens} unit={unit} />
    </Box>
  );
}

/** What a piece costs, as in "3 tk". */
function TokenChip({ tokens, unit }: { tokens: number; unit: string }) {
  return (
    <Box
      component="span"
      sx={{
        px: 0.5,
        borderRadius: REPAIR_RADIUS.sm,
        border: `1px solid ${rc("border")}`,
        fontFamily: REPAIR_FONTS.mono,
        fontSize: "0.625rem",
        whiteSpace: "nowrap",
        color: rc("foreground"),
      }}
    >
      {tokens} {unit}
    </Box>
  );
}

type SocketState = "idle" | "powered" | "failed" | "unreached";

/**
 * The puzzle area of floor 3: the token budget, Sof-IA on her lane, the
 * three steps of the protocol and the lane ends. After a check it shows
 * how far the power went, and after the right one, the plan to authorize.
 */
export function ProtocolCircuit({
  puzzle,
  board,
  run,
  steps,
  authorized,
}: {
  puzzle: ProtocolPuzzleContent;
  board: Board;
  /** The run of the current placement. */
  run: CircuitRun;
  /** Target ids of the steps, in order. */
  steps: readonly string[];
  authorized: boolean;
}) {
  const checked = board.phase !== "idle";
  const animated = board.phase === "running";
  const locked = board.phase === "running" || board.phase === "solved";
  const pieceAt = (step: string) => piecesIn(board.placement, step)[0];
  const cost = steps.reduce((sum, step) => {
    const id = pieceAt(step);
    return sum + (id ? (puzzle.pieces[id]?.tokens ?? 0) : 0);
  }, 0);
  const diverted = checked && run.outcome === "diverted";
  const reachedEnd = checked && run.crossed === steps.length;
  const delay = (column: number) => `${column * FLOW_STEP_MS}ms`;

  const socketState = (i: number): SocketState => {
    if (!checked) return "idle";
    if (i < run.crossed) return "powered";
    if (i === run.crossed && run.outcome !== "wrongTarget") return "failed";
    return "unreached";
  };
  const wire = (state: SocketState) =>
    state === "powered"
      ? rc("primary")
      : state === "failed"
        ? rc("destructive")
        : rc("primary", 0.3);

  return (
    <Box
      data-testid="protocol-circuit"
      data-outcome={checked ? run.outcome : "open"}
      sx={{ position: "relative", display: "grid", gap: 0.75 }}
    >
      <TokenMeter
        label={puzzle.budgetLabel}
        unit={puzzle.tokenUnit}
        budget={puzzle.budget}
        cost={cost}
      />

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: `auto repeat(${steps.length}, minmax(0, 1fr)) auto`,
          alignItems: "start",
        }}
      >
        <LaneColumn>
          {LANE_Y.map((_, lane) => (
            <LaneLabel
              // biome-ignore lint/suspicious/noArrayIndexKey: a lane is its position
              key={lane}
              lit={lane === puzzle.source.lane}
              label={lane === puzzle.source.lane ? puzzle.source.label : ""}
              side="start"
            />
          ))}
        </LaneColumn>

        {steps.map((step, i) => {
          const id = pieceAt(step);
          const piece = id ? board.pieces.get(id) : undefined;
          const link = id ? puzzle.pieces[id] : undefined;
          const state = socketState(i);
          const isCursor = board.cursor === `target:${step}`;
          return (
            <Box
              key={step}
              data-testid={`socket-${step}`}
              data-piece={id ?? ""}
              data-state={state}
              sx={{
                display: "grid",
                gridTemplateRows: `${LANES_PX}px auto`,
                // Neither the column nor its own track may grow to fit the
                // chip's single line of text.
                gridTemplateColumns: "minmax(0, 1fr)",
                minWidth: 0,
              }}
            >
              <DropZone
                id={`target:${step}`}
                label={`${puzzle.stepLabel} ${i + 1}`}
                active={board.dragging !== null}
                sx={{
                  position: "relative",
                  border: `1px dashed ${rc("border")}`,
                  ...(isCursor && cursorOutline(2)),
                  ...(board.held !== null && {
                    borderColor: rc("accent", 0.7),
                  }),
                }}
              >
                <Box
                  component="span"
                  aria-hidden
                  sx={{
                    ...labelXs,
                    position: "absolute",
                    top: 2,
                    left: 6,
                    fontSize: "0.5625rem",
                    pointerEvents: "none",
                  }}
                >
                  {puzzle.stepLabel} {i + 1}
                </Box>
                <Box
                  component="svg"
                  viewBox={VIEWBOX}
                  preserveAspectRatio="none"
                  aria-hidden
                  onClick={() => board.click(`target:${step}`)}
                  sx={{
                    display: "block",
                    width: "100%",
                    height: LANES_PX,
                    cursor: "pointer",
                  }}
                >
                  {LANE_Y.map((y) => (
                    <g key={y} stroke={rc("primary", 0.25)} strokeWidth={2}>
                      <line x1={0} y1={y} x2={10} y2={y} />
                      <line x1={90} y1={y} x2={100} y2={y} />
                    </g>
                  ))}
                  {link && (
                    <Box
                      component="path"
                      d={linkPath(link.from, link.to)}
                      fill="none"
                      vectorEffect="non-scaling-stroke"
                      stroke={animated ? rc("primary") : wire(state)}
                      strokeWidth={3}
                      sx={{
                        ...(animated &&
                          state !== "unreached" && {
                            animation: `${flow} ${FLOW_STEP_MS}ms linear ${delay(i + 1)} both`,
                          }),
                        ...(state === "powered" &&
                          !animated && {
                            filter: `drop-shadow(0 0 3px ${rc("primary")})`,
                          }),
                        "@media (prefers-reduced-motion: reduce)": {
                          animation: "none",
                        },
                      }}
                    />
                  )}
                  {diverted && i === run.crossed && (
                    <path
                      d={`M 50 ${laneY(run.lane)} L 50 0`}
                      fill="none"
                      stroke={rc("destructive")}
                      strokeWidth={3}
                      strokeDasharray="6 4"
                      vectorEffect="non-scaling-stroke"
                    />
                  )}
                </Box>
              </DropZone>
              <Box sx={{ pt: 0.5, px: 0.25 }}>
                {piece && link ? (
                  <SocketChip
                    piece={piece}
                    tokens={link.tokens}
                    unit={puzzle.tokenUnit}
                    draggable={!locked}
                    wrong={
                      board.phase === "failed" &&
                      (board.lastCheck?.wrong.includes(piece.id) ?? false)
                    }
                    onClick={() => board.click(`target:${step}`)}
                  />
                ) : null}
              </Box>
            </Box>
          );
        })}

        <LaneColumn>
          {LANE_Y.map((_, lane) => {
            const end = puzzle.ends.find((e) => e.lane === lane);
            const lit = reachedEnd && run.lane === lane;
            return (
              <LaneLabel
                // biome-ignore lint/suspicious/noArrayIndexKey: a lane is its position
                key={lane}
                lit={lit}
                tone={
                  lit && end?.goal ? "success" : lit ? "destructive" : undefined
                }
                label={end?.label ?? ""}
                side="end"
                testId={end ? `end-${lane}` : undefined}
              />
            );
          })}
        </LaneColumn>
      </Box>

      <Box
        data-testid="invader"
        data-lit={diverted ? "yes" : "no"}
        sx={{
          position: "absolute",
          top: 0,
          right: 0,
          px: 1,
          py: 0.25,
          borderRadius: REPAIR_RADIUS.sm,
          border: `1px solid ${diverted ? rc("destructive") : rc("border")}`,
          color: diverted ? rc("destructive") : rc("mutedForeground"),
          opacity: diverted ? 1 : 0.45,
          fontFamily: REPAIR_FONTS.mono,
          fontSize: "0.625rem",
          letterSpacing: "0.12em",
          ...(diverted && { animation: REPAIR_ANIMATIONS.flicker }),
        }}
      >
        {puzzle.invaderLabel}
      </Box>

      {board.phase === "solved" && (
        <Box
          data-testid="protocol-plan"
          sx={{
            position: "relative",
            p: 1.5,
            borderRadius: REPAIR_RADIUS.md,
            border: `1px solid ${rc("success", 0.5)}`,
            bgcolor: rc("success", 0.08),
          }}
        >
          <Box component="p" sx={{ ...labelXs, m: 0, mb: 0.75 }}>
            {puzzle.planTitle}
          </Box>
          <Box
            component="ol"
            sx={{ m: 0, pl: 2.5, fontSize: "0.8125rem", lineHeight: 1.5 }}
          >
            {steps.map((step) => {
              const id = pieceAt(step);
              const piece = id ? board.pieces.get(id) : undefined;
              return piece ? <li key={step}>{piece.text}</li> : null;
            })}
          </Box>
          {authorized && (
            <Box
              data-testid="protocol-authorized"
              sx={{
                position: "absolute",
                inset: 0,
                display: "grid",
                placeItems: "center",
                bgcolor: rc("background", 0.65),
                fontFamily: REPAIR_FONTS.display,
                fontWeight: 700,
                letterSpacing: "0.06em",
                color: rc("success"),
                textAlign: "center",
                animation: REPAIR_ANIMATIONS.stamp,
              }}
            >
              {puzzle.authorized}
            </Box>
          )}
        </Box>
      )}
    </Box>
  );
}

function LaneColumn({ children }: { children: ReactNode }) {
  return (
    <Box sx={{ display: "grid", gridTemplateRows: `${LANES_PX}px` }}>
      <Box sx={{ display: "grid", gridTemplateRows: "repeat(3, 1fr)" }}>
        {children}
      </Box>
    </Box>
  );
}

function LaneLabel({
  label,
  lit,
  tone,
  side,
  testId,
}: {
  label: string;
  lit: boolean;
  tone?: "success" | "destructive";
  side: "start" | "end";
  testId?: string;
}) {
  const color = tone ? rc(tone) : lit ? rc("primary") : rc("primary", 0.35);
  return (
    <Box
      data-testid={testId}
      data-lit={lit ? "yes" : "no"}
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: side === "start" ? "flex-end" : "flex-start",
        flexDirection: side === "start" ? "row" : "row-reverse",
        gap: 0.75,
        px: 0.5,
        fontFamily: REPAIR_FONTS.mono,
        fontSize: "0.625rem",
        letterSpacing: "0.08em",
        whiteSpace: "nowrap",
        color: label ? color : "transparent",
      }}
    >
      {label}
      <Box
        aria-hidden
        sx={{
          width: 8,
          height: 8,
          borderRadius: "50%",
          bgcolor: label ? color : rc("primary", 0.2),
          ...(lit && { boxShadow: `0 0 8px ${color}` }),
        }}
      />
    </Box>
  );
}

/** The token budget, filled by what the steps in place would cost. */
function TokenMeter({
  label,
  unit,
  budget,
  cost,
}: {
  label: string;
  unit: string;
  budget: number;
  cost: number;
}) {
  const over = Math.max(cost - budget, 0);
  return (
    <Box
      data-testid="token-meter"
      data-cost={cost}
      data-budget={budget}
      sx={{ display: "flex", alignItems: "center", gap: 1, pr: 10 }}
    >
      <Box component="span" sx={{ ...labelXs, fontSize: "0.625rem" }}>
        {label}
      </Box>
      <Box sx={{ display: "flex", gap: "2px" }}>
        {Array.from({ length: budget + over }, (_, i) => (
          <Box
            // biome-ignore lint/suspicious/noArrayIndexKey: a cell is its position
            key={i}
            aria-hidden
            sx={{
              width: TOKEN_PX,
              height: 10,
              borderRadius: "1px",
              ...(i >= budget
                ? { bgcolor: rc("destructive"), ml: i === budget ? "6px" : 0 }
                : i < cost
                  ? { bgcolor: rc("primary", 0.85) }
                  : { border: `1px solid ${rc("primary", 0.4)}` }),
            }}
          />
        ))}
      </Box>
      <Box
        component="span"
        sx={{
          fontFamily: REPAIR_FONTS.mono,
          fontSize: "0.75rem",
          color: over > 0 ? rc("destructive") : rc("foreground"),
        }}
      >
        {cost}/{budget} {unit}
      </Box>
    </Box>
  );
}

/**
 * A piece in a step: what it costs and the start of its text, on one line.
 * Its whole text stays readable in the slot.
 */
function SocketChip({
  piece,
  tokens,
  unit,
  draggable,
  wrong,
  onClick,
}: {
  piece: BoardPiece;
  tokens: number;
  unit: string;
  draggable: boolean;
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
        display: "flex",
        alignItems: "center",
        gap: 0.75,
        minWidth: 0,
        overflow: "hidden",
        px: 0.75,
        py: 0.5,
        border: `1px solid ${wrong ? rc("destructive") : rc("border")}`,
        bgcolor: wrong ? rc("destructive", 0.12) : rc("card"),
      }}
    >
      <TokenChip tokens={tokens} unit={unit} />
      <Box
        component="span"
        title={piece.text}
        sx={{
          minWidth: 0,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
          fontSize: "0.75rem",
          color: rc("foreground"),
        }}
      >
        {piece.text}
      </Box>
    </DraggablePiece>
  );
}
