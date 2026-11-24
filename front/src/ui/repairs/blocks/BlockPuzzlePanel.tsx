"use client";

import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { Box } from "@mui/material";
import { type ReactNode, useEffect, useRef } from "react";
import { createPortal } from "react-dom";

import type { BlockPuzzleBase, Verdict } from "@/shared/repairs/blockPuzzle";
import { AiMessage } from "@/ui/terminal/TerminalParts";

import {
  RepairButton,
  RepairControls,
  RepairStage,
  RichText,
} from "../primitives";
import {
  cursorOutline,
  REPAIR_ANIMATIONS,
  REPAIR_FONTS,
  REPAIR_RADIUS,
  rc,
  SANS_LABELS,
} from "../repairTokens";
import { BlockSlot } from "./BlockSlot";
import { collision, DropZone } from "./dnd";
import { type AidPlacement, PieceOverlay } from "./PieceCard";
import type { Board, BoardPiece } from "./useBlockBoard";

/**
 * The layout every block terminal shares, after the sketch of the Fase 2
 * panels: the inserted blocks on top, the floor's puzzle in the middle and
 * CONFIRMA at the bottom. The floor brings the board, the aid of each piece
 * and the puzzle area.
 */
export function BlockPuzzlePanel({
  content,
  board,
  aiLabel,
  renderAid,
  aidPlacement,
  areaLabel,
  area,
  failure,
  feedbackOf,
  sansLabels = false,
}: {
  content: BlockPuzzleBase;
  board: Board;
  /** Sof-IA's name in the chat, from the terminal frame. */
  aiLabel: string;
  renderAid: (piece: BoardPiece) => ReactNode;
  aidPlacement: AidPlacement;
  areaLabel: string;
  area: ReactNode;
  /** What Sof-IA says about the last wrong check, as a whole. */
  failure: Verdict | null;
  /** Why a piece does not belong, said once a check marks it wrong. */
  feedbackOf: (pieceId: string) => string | undefined;
  /** Draws the labels, keys and counts in the sans font, not the pixel one. */
  sansLabels?: boolean;
}) {
  const { labels } = content;
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 120, tolerance: 6 },
    }),
  );
  const verdictRef = useRef<HTMLDivElement>(null);
  const noBlocks = board.slots.every((slot) => slot === null);
  const dragged = board.dragging ? board.pieces.get(board.dragging) : undefined;
  const solved = board.phase === "solved";

  // The verdict sits under the puzzle, out of view on a small screen.
  useEffect(() => {
    if (board.phase === "failed" || board.phase === "solved") {
      verdictRef.current?.scrollIntoView?.({
        block: "nearest",
        behavior: "smooth",
      });
    }
  }, [board.phase]);

  const wrongLines =
    board.phase === "failed"
      ? (board.lastCheck?.wrong ?? []).flatMap((id) => {
          const feedback = feedbackOf(id);
          const piece = board.pieces.get(id);
          return feedback && piece
            ? [{ id, name: piece.label ?? piece.text, feedback }]
            : [];
        })
      : [];

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collision}
      onDragStart={board.dnd.onDragStart}
      onDragEnd={board.dnd.onDragEnd}
      onDragCancel={board.dnd.onDragCancel}
    >
      <RepairStage
        gap={1}
        sansLabels={sansLabels}
        header={
          <CompactHeader
            title={content.title}
            instructions={content.instructions}
          />
        }
      >
        <Box
          sx={{
            display: "flex",
            flex: "1 1 auto",
            minHeight: 0,
            flexDirection: "column",
            gap: 1,
            overflowY: "auto",
            pr: 0.5,
            pb: 0.5,
          }}
        >
          <DropZone
            id="slots"
            label={labels.blocks}
            active={board.dragging !== null && board.isPlaced(board.dragging)}
            testId="block-slots"
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
              gap: 1.5,
              p: 0.5,
            }}
          >
            {board.slots.map((slot, i) => (
              <BlockSlot
                // biome-ignore lint/suspicious/noArrayIndexKey: a slot is its position
                key={i}
                slot={slot}
                board={board}
                labels={labels}
                renderAid={renderAid}
                aidPlacement={aidPlacement}
              />
            ))}
          </DropZone>

          {noBlocks && (
            <AiMessage label={aiLabel}>
              <p>{labels.noBlocks}</p>
            </AiMessage>
          )}

          <Box
            key={board.failTick}
            component="section"
            aria-label={areaLabel}
            data-phase={board.phase}
            sx={{
              flexShrink: 0,
              borderRadius: REPAIR_RADIUS.lg,
              border: `1px solid ${rc("border")}`,
              bgcolor: rc("surface", 0.6),
              p: 1.5,
              ...(board.phase === "failed" && {
                animation: REPAIR_ANIMATIONS.shake,
              }),
              "@media (prefers-reduced-motion: reduce)": { animation: "none" },
            }}
          >
            {area}
          </Box>

          {(board.phase === "failed" || solved) && (
            <Box ref={verdictRef} aria-live="polite" data-testid="verdict">
              <AiMessage label={aiLabel} wide>
                <VerdictCard
                  tone={solved ? "ok" : "warn"}
                  verdict={solved ? content.success : failure}
                  lines={wrongLines}
                />
              </AiMessage>
            </Box>
          )}
        </Box>

        <Box
          component="footer"
          sx={{
            display: "flex",
            flexShrink: 0,
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "center",
            columnGap: 3,
            rowGap: 1,
            borderTop: `1px solid ${rc("border")}`,
            pt: 1.25,
          }}
        >
          <Box
            sx={{
              borderRadius: REPAIR_RADIUS.md,
              transition: "all 150ms",
              ...(board.cursor === "confirm" && {
                transform: "scale(1.02)",
                ...cursorOutline(2),
              }),
            }}
          >
            <RepairButton
              disabled={!board.confirmable && !solved}
              onClick={() => board.click("confirm")}
              title={
                board.phase === "idle" && !board.confirmable
                  ? labels.confirmDisabledHint
                  : undefined
              }
            >
              {solved ? labels.conclude : labels.confirm}
            </RepairButton>
          </Box>
          <RepairControls controls={content.controls} />
        </Box>
      </RepairStage>

      {/* Portal: the terminal animates with transform, which would offset a fixed overlay. */}
      {createPortal(
        <DragOverlay
          zIndex={2000}
          dropAnimation={{
            duration: 180,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          {dragged ? (
            // The overlay leaves the stage, so it takes the font again.
            <Box sx={sansLabels ? SANS_LABELS : undefined}>
              <PieceOverlay
                piece={dragged}
                aid={renderAid(dragged)}
                aidPlacement={aidPlacement}
              />
            </Box>
          ) : null}
        </DragOverlay>,
        document.body,
      )}
    </DndContext>
  );
}

/**
 * The task on one line and the instruction under it. The shell's header
 * already names the terminal, so the panel leaves room for the puzzle.
 */
function CompactHeader({
  title,
  instructions,
}: {
  title: string;
  instructions: string;
}) {
  return (
    <Box component="header">
      <Box
        component="h3"
        sx={{
          m: 0,
          mb: 0.75,
          fontFamily: REPAIR_FONTS.display,
          fontSize: "0.9375rem",
          fontWeight: 600,
          color: rc("foreground", 0.85),
        }}
      >
        {title}
      </Box>
      <Box
        component="p"
        data-testid="repair-instructions"
        sx={{
          m: 0,
          borderLeft: `3px solid ${rc("primary")}`,
          borderRadius: REPAIR_RADIUS.md,
          bgcolor: rc("primary", 0.08),
          px: 1.5,
          py: 0.75,
          fontSize: "0.9375rem",
          lineHeight: 1.45,
          color: rc("foreground"),
        }}
      >
        <RichText text={instructions} />
      </Box>
    </Box>
  );
}

function VerdictCard({
  tone,
  verdict,
  lines,
}: {
  tone: "ok" | "warn";
  verdict: Verdict | null;
  lines: { id: string; name: string; feedback: string }[];
}) {
  const color = tone === "ok" ? "success" : "warning";
  return (
    <Box
      sx={{
        px: 2,
        py: 1.25,
        borderRadius: REPAIR_RADIUS.lg,
        border: `1px solid ${rc(color, 0.45)}`,
        bgcolor: rc(color, 0.08),
        fontSize: "0.875rem",
        lineHeight: 1.5,
        "& p": { m: 0 },
        "& p + p": { mt: 0.75 },
      }}
    >
      {verdict && (
        <p>
          <Box component="strong" sx={{ color: rc(color) }}>
            {verdict.title}.
          </Box>{" "}
          {verdict.body}
        </p>
      )}
      {lines.map((line) => (
        <p key={line.id}>
          <Box component="strong" sx={{ color: rc("foreground") }}>
            {line.name}:
          </Box>{" "}
          {line.feedback}
        </p>
      ))}
    </Box>
  );
}
