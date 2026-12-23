"use client";

import {
  type CollisionDetection,
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
  PointerSensor,
  pointerWithin,
  rectIntersection,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { Box, type SxProps, type Theme } from "@mui/material";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";

import type { PromptContent } from "@/shared/repairs/content";
import { AiMessage } from "@/ui/terminal/TerminalParts";

import {
  RepairButton,
  RepairControls,
  RepairHeader,
  RepairStage,
} from "./primitives";
import { takeKey, useRepairKeys } from "./RepairKeys";
import {
  cursorOutline,
  labelXs,
  REPAIR_FONTS,
  REPAIR_RADIUS,
  REPAIR_SHADOWS,
  rc,
} from "./repairTokens";
import type { RepairPanelProps } from "./types";
import { useRepairProgress } from "./useRepairProgress";

type PromptBlock = PromptContent["blocks"][number];
type PromptCategory = PromptContent["categories"][number];
type Placement = Record<string, string | undefined>;
type Dir = "up" | "down" | "left" | "right";
type Mode = "pick" | "place";
type RegisterNode = (el: HTMLElement | null) => void;

/** What survives closing and reopening the terminal. */
interface PromptProgress {
  placement: Placement;
  /** Blocks fixed by a validation: green and no longer movable. */
  locked: string[];
  /** Shuffled once per session; each block keeps its home in the pool grid. */
  poolOrder: string[];
}

const POOL_ID = "pool";
const VALIDATE_ID = "validate";

const KEY_DIRS: Record<string, Dir> = {
  w: "up",
  ArrowUp: "up",
  s: "down",
  ArrowDown: "down",
  a: "left",
  ArrowLeft: "left",
  d: "right",
  ArrowRight: "right",
};

// Pointer inside the area first; without a pointer, rectangle intersection.
const collision: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  return hits.length > 0 ? hits : rectIntersection(args);
};

// Spatial navigation: picks the closest target in the pressed direction by
// the on-screen centers, so it works with any grid the layout ends up with.
function findNext(
  nodes: Map<string, HTMLElement>,
  from: string | null,
  dir: Dir,
  candidates: string[],
): string | null {
  const origin = from ? nodes.get(from)?.getBoundingClientRect() : undefined;
  if (!origin) return candidates[0] ?? null;
  const ox = origin.left + origin.width / 2;
  const oy = origin.top + origin.height / 2;
  const horizontal = dir === "left" || dir === "right";
  let best: string | null = null;
  let bestScore = Number.POSITIVE_INFINITY;
  for (const id of candidates) {
    if (id === from) continue;
    const r = nodes.get(id)?.getBoundingClientRect();
    if (!r) continue;
    const dx = r.left + r.width / 2 - ox;
    const dy = r.top + r.height / 2 - oy;
    const primary =
      dir === "right" ? dx : dir === "left" ? -dx : dir === "down" ? dy : -dy;
    if (primary <= 1) continue;
    const ortho = horizontal ? Math.abs(dy) : Math.abs(dx);
    const score = primary + (horizontal ? 4 : 2) * ortho;
    if (score < bestScore) {
      bestScore = score;
      best = id;
    }
  }
  return best;
}

/** Fills each {name} of a template with its value. */
function fillTemplate(template: string, values: Record<string, string>) {
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in values ? (values[name] as string) : match,
  );
}

/**
 * What Sof-IA says about a block in the wrong field: why a distractor is
 * an inadequate request, or what the field asks for instead.
 */
function warningFor(
  prompt: PromptContent,
  block: PromptBlock,
  zone: PromptCategory,
): string {
  if (block.why !== undefined) {
    return fillTemplate(prompt.warnings.distractor, {
      text: block.text,
      why: block.why,
      zone: zone.label,
    });
  }
  const own = prompt.categories.find((c) => c.id === block.category);
  return fillTemplate(prompt.warnings.wrongZone, {
    text: block.text,
    describes: own?.describes ?? "",
    zoneDescribes: zone.describes,
    zone: zone.label,
  });
}

function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

function blockTone(locked?: boolean, wrong?: boolean) {
  if (locked)
    return { borderColor: rc("success"), bgcolor: rc("success", 0.15) };
  if (wrong) {
    return { borderColor: rc("destructive"), bgcolor: rc("destructive", 0.15) };
  }
  return { borderColor: rc("border"), bgcolor: rc("card") };
}

function BlockCard({
  block,
  wrong,
  locked,
  overlay,
}: {
  block: PromptBlock;
  wrong?: boolean;
  locked?: boolean;
  overlay?: boolean;
}) {
  return (
    <Box
      sx={{
        height: "100%",
        borderRadius: REPAIR_RADIUS.md,
        border: "1px solid",
        px: 1.5,
        py: 1,
        textAlign: "left",
        fontSize: "0.8125rem",
        color: rc("foreground"),
        fontFamily: REPAIR_FONTS.sans,
        ...blockTone(locked, wrong),
        ...(overlay && {
          transform: "rotate(2deg) scale(1.05)",
          cursor: "grabbing",
          borderColor: rc("primary"),
          boxShadow: REPAIR_SHADOWS.glow,
        }),
      }}
    >
      {block.text}
    </Box>
  );
}

function DraggableBlock({
  block,
  wrong,
  locked = false,
  focused,
  held,
  onPick,
  register,
}: {
  block: PromptBlock;
  wrong?: boolean;
  locked?: boolean;
  focused?: boolean;
  held?: boolean;
  onPick?: () => void;
  register: RegisterNode;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: block.id,
    disabled: locked,
  });
  const ref = useCallback(
    (el: HTMLElement | null) => {
      setNodeRef(el);
      register(el);
    },
    [setNodeRef, register],
  );
  return (
    <Box
      ref={ref}
      {...attributes}
      {...listeners}
      // Out of the focus order: the keyboard goes through the minigame cursor.
      tabIndex={-1}
      // Capture phase: runs before dnd-kit's onPointerDown without replacing it.
      onPointerDownCapture={locked ? undefined : onPick}
      data-testid={`block-${block.id}`}
      sx={{
        touchAction: "none",
        borderRadius: REPAIR_RADIUS.md,
        transition: "all 150ms",
        cursor: locked ? "default" : "grab",
        "&:active": { cursor: locked ? "default" : "grabbing" },
        ...(isDragging && { opacity: 0.4 }),
        ...(focused && { transform: "scale(1.02)", ...cursorOutline(2) }),
        ...(held && {
          transform: "translateY(-4px)",
          boxShadow: REPAIR_SHADOWS.glow,
          ...cursorOutline(2, "accent"),
        }),
      }}
    >
      <BlockCard block={block} wrong={!!wrong} locked={locked} />
    </Box>
  );
}

function DropZone({
  id,
  dragging,
  disabled = false,
  selected = false,
  register,
  sx,
  children,
}: {
  id: string;
  dragging: boolean;
  disabled?: boolean;
  selected?: boolean;
  register?: RegisterNode;
  sx?: SxProps<Theme>;
  children: ReactNode;
}) {
  // Disabled = out of collision detection: dropping here sends the block back.
  const { setNodeRef, isOver } = useDroppable({ id, disabled });
  const ref = useCallback(
    (el: HTMLElement | null) => {
      setNodeRef(el);
      register?.(el);
    },
    [setNodeRef, register],
  );
  const state =
    isOver || selected
      ? {
          borderColor: rc("primary"),
          bgcolor: rc("primary", 0.1),
          boxShadow: REPAIR_SHADOWS.glow,
        }
      : dragging && disabled
        ? { borderColor: rc("border"), opacity: 0.5 }
        : dragging
          ? { borderStyle: "dashed", borderColor: rc("primary", 0.4) }
          : { borderColor: rc("border") };
  return (
    <Box
      ref={ref}
      data-testid={`zone-${id}`}
      sx={[
        {
          borderRadius: REPAIR_RADIUS.md,
          border: "1px solid",
          p: 1.5,
          transition: "all 150ms",
        },
        ...(Array.isArray(sx) ? sx : [sx]),
        state,
      ]}
    >
      {children}
    </Box>
  );
}

export function PromptRepair({
  instanceId,
  content,
  onAttempt,
  onFail,
  onSolved,
}: RepairPanelProps) {
  const prompt = content.prompt;
  const { blocks, categories, zoneCapacity } = prompt;

  const [progress, setProgress] = useRepairProgress<PromptProgress>(
    instanceId,
    () => ({
      placement: {},
      locked: [],
      poolOrder: shuffle(blocks.map((b) => b.id)),
    }),
  );
  const { placement, locked } = progress;

  const [activeId, setActiveId] = useState<string | null>(null);
  const [wrong, setWrong] = useState<string[]>([]);
  // Counts the wrong validations, so each one brings the warnings in view.
  const [wrongChecks, setWrongChecks] = useState(0);
  const warningsRef = useRef<HTMLDivElement>(null);
  // Keyboard: "pick" walks the blocks; "place" walks the zones holding one.
  const [mode, setMode] = useState<Mode>("pick");
  const [cursor, setCursor] = useState<string | null>(null);
  const [held, setHeld] = useState<string | null>(null);
  const [zoneCursor, setZoneCursor] = useState<string | null>(null);
  const nodes = useRef(new Map<string, HTMLElement>());
  const registers = useRef(new Map<string, RegisterNode>());

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 120, tolerance: 6 },
    }),
  );

  const poolOrder = progress.poolOrder
    .map((id) => blocks.find((b) => b.id === id))
    .filter((b): b is PromptBlock => b !== undefined);
  const pool = poolOrder.filter((b) => !placement[b.id]);
  const activeBlock = blocks.find((b) => b.id === activeId);

  const setPlacement = (update: (p: Placement) => Placement) =>
    setProgress((prev) => ({ ...prev, placement: update(prev.placement) }));

  const zoneCount = (cat: string) =>
    blocks.filter((b) => placement[b.id] === cat).length;
  const openZones = categories
    .map((c) => c.id)
    .filter((id) => zoneCount(id) < zoneCapacity);
  // Half the blocks are distractors, so the pool never empties: the prompt
  // goes out once every field is full.
  const zonesFull = openZones.length === 0;
  const unmark = (id: string) => setWrong((w) => w.filter((x) => x !== id));

  // "pick" targets: pool, then placed blocks, then the button once enabled.
  const pickTargets = [
    ...pool.map((b) => b.id),
    ...categories.flatMap((c) =>
      blocks
        .filter((b) => placement[b.id] === c.id && !locked.includes(b.id))
        .map((b) => b.id),
    ),
    ...(zonesFull ? [VALIDATE_ID] : []),
  ];
  // Derived cursors: if the target is gone (moved by mouse), fall back.
  const pickCursor =
    cursor && pickTargets.includes(cursor) ? cursor : (pickTargets[0] ?? null);
  const placeCursor =
    zoneCursor && openZones.includes(zoneCursor)
      ? zoneCursor
      : (openZones[0] ?? null);
  const keyboardTarget = mode === "place" ? placeCursor : pickCursor;

  // Stable callbacks per id, so React and dnd-kit do not re-register nodes.
  function register(id: string): RegisterNode {
    let fn = registers.current.get(id);
    if (!fn) {
      fn = (el) => {
        if (el) nodes.current.set(id, el);
        else nodes.current.delete(id);
      };
      registers.current.set(id, fn);
    }
    return fn;
  }

  useEffect(() => {
    if (keyboardTarget) {
      nodes.current.get(keyboardTarget)?.scrollIntoView?.({ block: "nearest" });
    }
  }, [keyboardTarget]);

  // The warnings sit below the fields, out of view on a small screen.
  useEffect(() => {
    if (wrongChecks > 0) {
      warningsRef.current?.scrollIntoView?.({
        block: "nearest",
        behavior: "smooth",
      });
    }
  }, [wrongChecks]);

  // Mouse click or drag takes the keyboard cursor along.
  function pickWithMouse(id: string) {
    setCursor(id);
    if (mode === "place") cancelPlace();
  }

  function cancelPlace() {
    setHeld(null);
    setMode("pick");
  }

  function check() {
    const placed = blocks.filter((b) => placement[b.id]);
    const misplaced = placed
      .filter((b) => placement[b.id] !== b.category)
      .map((b) => b.id);
    onAttempt({
      correct: misplaced.length === 0,
      wrongCount: misplaced.length,
      choices: placed.map((b) => `${placement[b.id]}:${b.id}`),
    });
    if (misplaced.length === 0) {
      onSolved();
    } else {
      onFail?.();
      setWrong(misplaced);
      setWrongChecks((n) => n + 1);
      setProgress((prev) => ({
        ...prev,
        locked: placed
          .filter((b) => !misplaced.includes(b.id))
          .map((b) => b.id),
      }));
    }
  }

  function confirm() {
    if (mode === "place") {
      if (!held || !placeCursor) return;
      const idx = pool.findIndex((b) => b.id === held);
      const rest = pool.filter((b) => b.id !== held);
      const target = placeCursor;
      // The last open field fills up: the prompt is ready to send.
      const fillsLast =
        openZones.every((zone) => zone === target) &&
        zoneCount(target) + 1 >= zoneCapacity;
      setPlacement((p) => ({ ...p, [held]: target }));
      setZoneCursor(target);
      setCursor(
        fillsLast
          ? VALIDATE_ID
          : (rest[Math.min(idx, rest.length - 1)]?.id ?? VALIDATE_ID),
      );
      cancelPlace();
      return;
    }
    if (!pickCursor) return;
    if (pickCursor === VALIDATE_ID) {
      check();
    } else if (placement[pickCursor]) {
      setPlacement((p) => ({ ...p, [pickCursor]: undefined }));
      unmark(pickCursor);
    } else if (openZones.length > 0) {
      setCursor(pickCursor);
      setHeld(pickCursor);
      setMode("place");
    }
  }

  useRepairKeys((e) => {
    if (activeId) return false;
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    const dir = KEY_DIRS[key];
    if (dir) {
      takeKey(e);
      if (mode === "place") {
        const next = findNext(nodes.current, placeCursor, dir, openZones);
        if (next) setZoneCursor(next);
      } else {
        const next = findNext(nodes.current, pickCursor, dir, pickTargets);
        if (next) setCursor(next);
      }
      return true;
    }
    if (key === "Enter" || key === " ") {
      // Also keeps Enter/Space from "clicking" a button that still has focus.
      takeKey(e);
      if (!e.repeat) confirm();
      return true;
    }
    if ((key === "Escape" || key === "Backspace") && mode === "place") {
      takeKey(e);
      cancelPlace();
      return true;
    }
    return false;
  });

  function onDragStart(e: DragStartEvent) {
    const id = String(e.active.id);
    setActiveId(id);
    setCursor(id);
    unmark(id);
    cancelPlace();
  }

  function onDragEnd(e: DragEndEvent) {
    setActiveId(null);
    if (!e.over) return;
    const id = String(e.active.id);
    const target = e.over.id === POOL_ID ? undefined : String(e.over.id);
    const others = blocks.filter(
      (b) => b.id !== id && placement[b.id] === target,
    );
    if (target && others.length >= zoneCapacity) return;
    setPlacement((p) => ({ ...p, [id]: target }));
  }

  const placing = mode === "place";

  // One warning per wrong block still in a field, in the order of the fields.
  const warnings = categories.flatMap((cat) =>
    blocks
      .filter((b) => placement[b.id] === cat.id && wrong.includes(b.id))
      .map((b) => ({ id: b.id, text: warningFor(prompt, b, cat) })),
  );

  return (
    <RepairStage
      gap={2}
      header={
        <RepairHeader
          terminal={prompt.terminal}
          title={prompt.title}
          instructions={prompt.instructions}
        />
      }
    >
      <DndContext
        sensors={sensors}
        collisionDetection={collision}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        onDragCancel={() => setActiveId(null)}
      >
        <Box
          sx={{ display: "flex", flex: 1, flexDirection: "column", gap: 1.5 }}
        >
          <DropZone
            id={POOL_ID}
            dragging={!!activeId}
            sx={{ flexShrink: 0, bgcolor: rc("card") }}
          >
            <Box component="p" sx={{ ...labelXs, m: 0 }}>
              {prompt.poolLabel} ({pool.length})
            </Box>
            <Box
              sx={{
                mt: 1,
                display: "grid",
                gridAutoRows: "1fr",
                gridTemplateColumns: {
                  xs: "repeat(2, 1fr)",
                  lg: "repeat(4, 1fr)",
                },
                gap: 1,
              }}
            >
              {poolOrder.map((b) =>
                placement[b.id] ? (
                  <Box
                    key={b.id}
                    aria-hidden
                    sx={{
                      minHeight: 40,
                      borderRadius: REPAIR_RADIUS.md,
                      border: `1px dashed ${rc("border", 0.6)}`,
                    }}
                  />
                ) : (
                  <DraggableBlock
                    key={b.id}
                    block={b}
                    focused={!placing && pickCursor === b.id}
                    held={held === b.id}
                    register={register(b.id)}
                    onPick={() => pickWithMouse(b.id)}
                  />
                ),
              )}
            </Box>
          </DropZone>

          <Box
            sx={{
              display: "grid",
              flex: 1,
              gridTemplateColumns: {
                xs: "repeat(2, 1fr)",
                lg: "repeat(4, 1fr)",
              },
              gap: 1.5,
            }}
          >
            {categories.map((cat) => {
              const inside = blocks.filter((b) => placement[b.id] === cat.id);
              const full =
                inside.length >= zoneCapacity &&
                !inside.some((b) => b.id === activeId);
              return (
                <DropZone
                  key={cat.id}
                  id={cat.id}
                  dragging={!!activeId || placing}
                  disabled={full}
                  selected={placing && placeCursor === cat.id}
                  register={register(cat.id)}
                  sx={{
                    display: "flex",
                    minHeight: 128,
                    flexDirection: "column",
                    bgcolor: rc("surface"),
                  }}
                >
                  <Box sx={{ flexShrink: 0 }}>
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "baseline",
                        justifyContent: "space-between",
                        gap: 1,
                      }}
                    >
                      <Box
                        component="p"
                        sx={{
                          m: 0,
                          fontFamily: REPAIR_FONTS.display,
                          fontSize: "0.875rem",
                          fontWeight: 600,
                          color: rc("primary"),
                        }}
                      >
                        {cat.label}
                      </Box>
                      <Box
                        component="span"
                        sx={{
                          fontFamily: REPAIR_FONTS.mono,
                          fontSize: "0.75rem",
                          color: rc("mutedForeground"),
                        }}
                      >
                        {inside.length}/{zoneCapacity}
                      </Box>
                    </Box>
                    <Box
                      component="span"
                      sx={{
                        fontSize: "0.8125rem",
                        color: rc("foreground", 0.8),
                      }}
                    >
                      {cat.hint}
                    </Box>
                  </Box>
                  <Box
                    sx={{
                      mt: 1,
                      flex: 1,
                      display: "flex",
                      flexDirection: "column",
                      gap: 1,
                    }}
                  >
                    {inside.map((b) => (
                      <DraggableBlock
                        key={b.id}
                        block={b}
                        wrong={wrong.includes(b.id)}
                        locked={locked.includes(b.id)}
                        focused={!placing && pickCursor === b.id}
                        register={register(b.id)}
                        onPick={() => pickWithMouse(b.id)}
                      />
                    ))}
                    {inside.length === 0 && (
                      <Box
                        component="p"
                        sx={{
                          m: 0,
                          borderRadius: REPAIR_RADIUS.md,
                          border: `1px dashed ${rc("border")}`,
                          py: 1.5,
                          textAlign: "center",
                          fontSize: "0.75rem",
                          color: rc("mutedForeground"),
                        }}
                      >
                        {prompt.dropHint}
                      </Box>
                    )}
                  </Box>
                </DropZone>
              );
            })}
          </Box>

          {warnings.length > 0 && (
            <Box ref={warningsRef} data-testid="prompt-warnings">
              <AiMessage label={content.frame.speakers.aiLabel} wide>
                {warnings.map(({ id, text }) => (
                  <Box
                    key={id}
                    component="p"
                    sx={{
                      px: 2,
                      py: 1.25,
                      borderRadius: REPAIR_RADIUS.lg,
                      border: `1px solid ${rc("warning", 0.45)}`,
                      bgcolor: rc("warning", 0.08),
                      fontSize: "0.875rem",
                      lineHeight: 1.5,
                    }}
                  >
                    {text}
                  </Box>
                ))}
              </AiMessage>
            </Box>
          )}
        </Box>

        {/* Portal: the modal animates with transform, which would offset a fixed overlay. */}
        {createPortal(
          <DragOverlay
            zIndex={2000}
            dropAnimation={{
              duration: 180,
              easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            {activeBlock ? <BlockCard block={activeBlock} overlay /> : null}
          </DragOverlay>,
          document.body,
        )}
      </DndContext>

      <Box
        component="footer"
        sx={{
          display: "flex",
          flexShrink: 0,
          flexDirection: "column",
          alignItems: "center",
          gap: 1,
          borderTop: `1px solid ${rc("border")}`,
          pt: 2,
        }}
      >
        <Box
          ref={register(VALIDATE_ID)}
          onPointerDownCapture={
            zonesFull ? () => pickWithMouse(VALIDATE_ID) : undefined
          }
          sx={{
            borderRadius: REPAIR_RADIUS.md,
            transition: "all 150ms",
            ...(!placing &&
              pickCursor === VALIDATE_ID && {
                transform: "scale(1.02)",
                ...cursorOutline(2),
              }),
          }}
        >
          <RepairButton
            disabled={!zonesFull}
            onClick={check}
            title={zonesFull ? undefined : prompt.validateDisabledHint}
          >
            {prompt.validateLabel}
          </RepairButton>
        </Box>
        <RepairControls controls={prompt.controls} />
      </Box>
    </RepairStage>
  );
}
