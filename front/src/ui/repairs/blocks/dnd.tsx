"use client";

import {
  type CollisionDetection,
  pointerWithin,
  rectIntersection,
  useDraggable,
  useDroppable,
} from "@dnd-kit/core";
import { Box, type SxProps, type Theme } from "@mui/material";
import type { ReactNode } from "react";

import { REPAIR_RADIUS, REPAIR_SHADOWS, rc } from "../repairTokens";

// Pointer inside the area first; without a pointer, rectangle intersection.
export const collision: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  return hits.length > 0 ? hits : rectIntersection(args);
};

/**
 * A piece the mouse can drag and click. It is the button itself, so its
 * label names the piece. The keyboard goes through the terminal's cursor,
 * so the piece stays out of the focus order.
 */
export function DraggablePiece({
  pieceId,
  origin,
  label,
  draggable,
  clickable,
  onClick,
  testId,
  sx,
  children,
}: {
  pieceId: string;
  /**
   * A piece shows in its slot and, once placed, in the area too. Each copy
   * needs its own id: dnd-kit forgets an id when a copy that shares it
   * unmounts, and the other copy could no longer start a drag.
   */
  origin: "slot" | "area";
  label: string;
  draggable: boolean;
  clickable: boolean;
  onClick: () => void;
  testId?: string;
  sx?: SxProps<Theme>;
  children: ReactNode;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `drag:${origin}:${pieceId}`,
    data: { pieceId },
    disabled: !draggable,
  });
  return (
    <Box
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      tabIndex={-1}
      aria-label={label}
      aria-disabled={!clickable}
      data-testid={testId}
      onClick={clickable ? onClick : undefined}
      sx={[
        {
          touchAction: "none",
          // The drag starts after a few pixels. Before that, a selectable
          // text would turn the gesture into a selection or a text drag.
          userSelect: "none",
          WebkitUserSelect: "none",
          borderRadius: REPAIR_RADIUS.md,
          cursor: draggable ? "grab" : clickable ? "pointer" : "default",
          "&:active": { cursor: draggable ? "grabbing" : undefined },
          ...(isDragging && { opacity: 0.35 }),
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {children}
    </Box>
  );
}

/** A place where a dragged piece can land. */
export function DropZone({
  id,
  label,
  active,
  testId,
  sx,
  children,
}: {
  id: string;
  label?: string;
  /** Lights the zone while a piece is dragged. */
  active: boolean;
  testId?: string;
  sx?: SxProps<Theme>;
  children: ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <Box
      ref={setNodeRef}
      aria-label={label}
      data-testid={testId}
      sx={[
        {
          borderRadius: REPAIR_RADIUS.md,
          transition: "box-shadow 150ms, background-color 150ms",
        },
        ...(Array.isArray(sx) ? sx : [sx]),
        isOver
          ? { boxShadow: REPAIR_SHADOWS.glow, bgcolor: rc("primary", 0.08) }
          : active
            ? { boxShadow: `0 0 0 1px ${rc("primary", 0.35)}` }
            : {},
      ]}
    >
      {children}
    </Box>
  );
}
