"use client";

import CloseIcon from "@mui/icons-material/Close";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import { Box, ButtonBase, IconButton, Portal } from "@mui/material";
import { useCallback, useEffect, useRef, useState } from "react";

import { EventBus } from "@/shared/events/event-bus";
import type { BackpackBlock, BackpackState } from "@/shared/events/game-events";
import { useCanvasViewport } from "@/ui/hooks/useCanvasViewport";
import { CanvasViewportLayer } from "@/ui/panels/CanvasViewportLayer";
import {
  type RepairKeyHandler,
  RepairKeysProvider,
  takeKey,
  useCapturedKeys,
  useRepairKeys,
} from "@/ui/repairs/RepairKeys";
import {
  cursorOutline,
  REPAIR_ANIMATIONS,
  REPAIR_FONTS,
  REPAIR_RADIUS,
  REPAIR_SHADOWS,
  rc,
} from "@/ui/repairs/repairTokens";
import { useGameUIStore } from "@/ui/state/game-ui-store";
import { UI_LAYERS } from "@/ui/theme/tokens";

import {
  assignSlots,
  dropsAt,
  EMPTY_SLOTS,
  isOnTrash,
  nextSlot,
  SLOT_CENTERS,
  SLOT_PX,
  type Slots,
  STAGE,
  TAB_PX,
  TRASH,
} from "./backpackSlots";

const TITLE = "Mochila";
/** Lighter than a terminal's, so the frozen game reads behind the spots. */
const BACKDROP = "rgba(0, 0, 0, 0.4)";
const BACKDROP_BLUR_PX = 3;
/**
 * Room the triangle leaves at the canvas edges, in px: above and below for
 * the HUD and the key hints, and at the sides.
 */
const EDGE_ROOM_PX = { y: 200, x: 64 } as const;
/** How far the pointer moves before a press on a block becomes a drag. */
const DRAG_START_PX = 6;
/** The card beside the chosen spot, and its gap from it, in px. */
const INFO = { width: 320, maxHeight: 400, gap: 20 } as const;
const HALF_SLOT = SLOT_PX / 2;

type Controls = [keys: string[], action: string][];

const CONTROLS: Controls = [
  [["W", "A", "D"], "escolher"],
  [["ENTER"], "soltar"],
  [[], "ou arraste para a lixeira"],
  [["TAB"], "fechar"],
];
const EMPTY_CONTROLS: Controls = [[["TAB"], "fechar"]];

/** A block held by the pointer, where it is now and what letting go does. */
interface Drag {
  block: BackpackBlock;
  slot: number;
  startX: number;
  startY: number;
  x: number;
  y: number;
  moved: boolean;
  drops: boolean;
  onTrash: boolean;
}

/**
 * The backpack the game opened through the UI store: three spots in a
 * triangle over the frozen game. The chosen spot shows its block's name
 * and snippets beside it. A block dragged off the triangle, or ENTER,
 * drops it at Marli's feet. The drop and the closing go back to the game
 * through the EventBus.
 */
export function BackpackHost() {
  const open = useGameUIStore((s) => s.backpackOpen);
  const backpack = useGameUIStore((s) => s.backpack);
  const closeBackpack = useGameUIStore((s) => s.closeBackpack);

  // The spots live here, mounted while the backpack is closed too, so a
  // block keeps its spot after a drop, a pickup or a reopening.
  const [slots, setSlots] = useState<Slots>(EMPTY_SLOTS);
  const placed = assignSlots(slots, backpack?.blocks.map((b) => b.id) ?? []);
  if (placed.some((id, i) => id !== slots[i])) setSlots(placed);

  const close = useCallback(() => {
    closeBackpack();
    EventBus.emit("backpack:close", undefined);
  }, [closeBackpack]);

  const drop = useCallback((blockId: string) => {
    EventBus.emit("backpack:drop", { blockId });
  }, []);

  if (!open || !backpack) return null;

  return (
    <BackpackOverlay
      backpack={backpack}
      slots={placed}
      onDrop={drop}
      onClose={close}
    />
  );
}

function BackpackOverlay({
  backpack,
  slots,
  onDrop,
  onClose,
}: {
  backpack: BackpackState;
  slots: Slots;
  onDrop: (blockId: string) => void;
  onClose: () => void;
}) {
  const viewport = useCanvasViewport();
  const handlerRef = useRef<RepairKeyHandler | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  useCapturedKeys(handlerRef, onClose);

  useEffect(() => {
    rootRef.current?.focus();
  }, []);

  // The triangle shrinks on a small canvas and never grows past its size.
  const scale = Math.min(
    1,
    (viewport.width - EDGE_ROOM_PX.x) / STAGE.width,
    (viewport.height - EDGE_ROOM_PX.y) / STAGE.height,
  );

  return (
    <CanvasViewportLayer viewport={viewport}>
      <Box
        ref={rootRef}
        role="dialog"
        aria-modal="true"
        aria-label={TITLE}
        tabIndex={-1}
        // A click on the game around the triangle closes it.
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        sx={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          bgcolor: BACKDROP,
          // The frozen game blurs behind the spots, so they stand out.
          backdropFilter: `blur(${BACKDROP_BLUR_PX}px)`,
          pointerEvents: "auto",
          zIndex: UI_LAYERS.PANEL,
          fontFamily: REPAIR_FONTS.sans,
          color: rc("foreground"),
          outline: "none",
        }}
      >
        <IconButton
          aria-label="Fechar mochila"
          onClick={onClose}
          sx={{
            position: "absolute",
            top: 12,
            right: 12,
            color: rc("mutedForeground"),
            "&:hover": { color: rc("foreground") },
          }}
        >
          <CloseIcon />
        </IconButton>
        <RepairKeysProvider handlerRef={handlerRef}>
          <BackpackTriangle
            blocks={backpack.blocks}
            slots={slots}
            scale={scale}
            onDrop={onDrop}
            onClose={onClose}
          />
        </RepairKeysProvider>
      </Box>
    </CanvasViewportLayer>
  );
}

function swallowClick(e: MouseEvent) {
  e.stopPropagation();
}

/**
 * What letting go at this client point does: whether the block drops, and
 * whether the pointer is on the bin.
 */
function zoneAt(stage: HTMLElement | null, clientX: number, clientY: number) {
  if (!stage) return { drops: true, onTrash: false };
  const rect = stage.getBoundingClientRect();
  const scale = rect.width / STAGE.width || 1;
  const x = (clientX - rect.left) / scale;
  const y = (clientY - rect.top) / scale;
  return { drops: dropsAt(x, y), onTrash: isOnTrash(x, y) };
}

function BackpackTriangle({
  blocks,
  slots,
  scale,
  onDrop,
  onClose,
}: {
  blocks: BackpackBlock[];
  slots: Slots;
  scale: number;
  onDrop: (blockId: string) => void;
  onClose: () => void;
}) {
  const [chosen, setChosen] = useState(0);
  const [drag, setDrag] = useState<Drag | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const byId = new Map(blocks.map((b) => [b.id, b]));
  const blockAt = (slot: number) => {
    const id = slots[slot];
    return id ? byId.get(id) : undefined;
  };
  const block = blockAt(chosen);

  useRepairKeys((e) => {
    const key = e.key.toLowerCase();
    if (key === "tab") {
      takeKey(e);
      onClose();
      return true;
    }
    const to = nextSlot(chosen, key);
    if (to !== null) {
      takeKey(e);
      setChosen(to);
      return true;
    }
    if (key === "enter" || key === " ") {
      takeKey(e);
      if (block && !e.repeat) onDrop(block.id);
      return true;
    }
    return false;
  });

  // While a block is held, the window follows the pointer, so letting go
  // anywhere on the page ends the drag.
  const dragging = drag !== null;
  const dragRef = useRef(drag);
  dragRef.current = drag;

  useEffect(() => {
    if (!dragging) return;
    const travelled = (d: Drag, e: PointerEvent) =>
      d.moved ||
      Math.hypot(e.clientX - d.startX, e.clientY - d.startY) > DRAG_START_PX;

    const move = (e: PointerEvent) => {
      setDrag(
        (d) =>
          d && {
            ...d,
            x: e.clientX,
            y: e.clientY,
            moved: travelled(d, e),
            ...zoneAt(stageRef.current, e.clientX, e.clientY),
          },
      );
    };
    const up = (e: PointerEvent) => {
      const d = dragRef.current;
      setDrag(null);
      if (!d || !travelled(d, e)) return;
      // The browser follows a drag with a click on what lies under both
      // ends, often the backdrop, which would close the backpack.
      window.addEventListener("click", swallowClick, {
        capture: true,
        once: true,
      });
      setTimeout(() => {
        window.removeEventListener("click", swallowClick, { capture: true });
      }, 0);
      if (zoneAt(stageRef.current, e.clientX, e.clientY).drops) {
        onDrop(d.block.id);
      }
    };
    const cancel = () => setDrag(null);

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
    };
  }, [dragging, onDrop]);

  const held = drag?.moved ? drag : null;

  return (
    <>
      <Box
        sx={{
          width: STAGE.width * scale,
          height: STAGE.height * scale,
          animation: REPAIR_ANIMATIONS.rise,
          "@media (prefers-reduced-motion: reduce)": { animation: "none" },
        }}
      >
        <Box
          ref={stageRef}
          data-testid="backpack-stage"
          sx={{
            position: "relative",
            width: STAGE.width,
            height: STAGE.height,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
          }}
        >
          <TrashBin held={held !== null} over={held?.onTrash ?? false} />
          {!held && (
            <BlockInfo
              slot={chosen}
              block={block}
              carriesNone={blocks.length === 0}
            />
          )}
          <Box
            component="ul"
            aria-label="Espaços da mochila"
            sx={{ m: 0, p: 0, listStyle: "none" }}
          >
            {SLOT_CENTERS.map((center, slot) => {
              const here = blockAt(slot);
              return (
                <Box
                  component="li"
                  // biome-ignore lint/suspicious/noArrayIndexKey: a spot is its place in the triangle
                  key={slot}
                  data-testid={`backpack-slot-${slot}`}
                  onPointerEnter={() => {
                    if (!drag) setChosen(slot);
                  }}
                  sx={{
                    position: "absolute",
                    left: center.x - SLOT_PX / 2,
                    top: center.y - SLOT_PX / 2,
                    width: SLOT_PX,
                    height: SLOT_PX,
                  }}
                >
                  {here ? (
                    <BlockFolder
                      block={here}
                      chosen={slot === chosen}
                      lifted={held?.slot === slot}
                      onChoose={() => setChosen(slot)}
                      onPress={(x, y) => {
                        setChosen(slot);
                        setDrag({
                          block: here,
                          slot,
                          startX: x,
                          startY: y,
                          x,
                          y,
                          moved: false,
                          drops: false,
                          onTrash: false,
                        });
                      }}
                    />
                  ) : (
                    <EmptySlot
                      chosen={slot === chosen}
                      onChoose={() => setChosen(slot)}
                    />
                  )}
                </Box>
              );
            })}
          </Box>
        </Box>
      </Box>

      <KeyHints controls={blocks.length > 0 ? CONTROLS : EMPTY_CONTROLS} />

      {held && (
        // On the page itself: the backdrop's blur would make it the box a
        // fixed element is placed in, and the canvas sits off the page's
        // corner when its window is not full screen.
        <Portal>
          <HeldBlock drag={held} scale={scale} />
        </Portal>
      )}
    </>
  );
}

/**
 * Where the card sits beside each spot: right of the top one and of the
 * bottom left one, left of the bottom right one. Beside a bottom spot it
 * grows upward, so it stays on the stage.
 */
function infoPlace(slot: number) {
  const { x, y } = SLOT_CENTERS[slot];
  const side =
    slot === 2
      ? { right: STAGE.width - (x - HALF_SLOT - INFO.gap) }
      : { left: x + HALF_SLOT + INFO.gap };
  const edge =
    slot === 0
      ? { top: y - HALF_SLOT - TAB_PX }
      : { bottom: STAGE.height - (y + HALF_SLOT) };
  return { ...side, ...edge };
}

/** The chosen block's name and snippets, or what an empty spot is for. */
function BlockInfo({
  slot,
  block,
  carriesNone,
}: {
  slot: number;
  block: BackpackBlock | undefined;
  carriesNone: boolean;
}) {
  return (
    <Box
      component="section"
      aria-live="polite"
      aria-label={block ? `Trechos de ${block.title}` : "Espaço livre"}
      sx={{
        position: "absolute",
        ...infoPlace(slot),
        width: INFO.width,
        maxHeight: INFO.maxHeight,
        display: "flex",
        flexDirection: "column",
        gap: 1.25,
        p: 2,
        bgcolor: rc("surface", 0.96),
        border: `1px solid ${rc("border")}`,
        borderRadius: REPAIR_RADIUS.md,
        boxShadow: REPAIR_SHADOWS.panel,
      }}
    >
      {block ? (
        <>
          <Box
            component="h2"
            sx={{
              m: 0,
              fontSize: "1.0625rem",
              fontWeight: 700,
              lineHeight: 1.25,
              color: rc("primary"),
            }}
          >
            {block.title}
          </Box>
          {block.snippets.length > 0 ? (
            <Box
              component="ul"
              sx={{
                m: 0,
                p: 0,
                pr: 0.5,
                listStyle: "none",
                display: "grid",
                gap: 1.25,
                overflowY: "auto",
                fontSize: "0.9375rem",
                lineHeight: 1.4,
              }}
            >
              {block.snippets.map((snippet) => (
                <Box
                  component="li"
                  key={snippet.id}
                  sx={{ pl: 1.25, borderLeft: `2px solid ${rc("border")}` }}
                >
                  {snippet.label && (
                    <Box
                      component="span"
                      sx={{
                        display: "block",
                        fontSize: "0.8125rem",
                        color: rc("mutedForeground"),
                      }}
                    >
                      {snippet.label}
                    </Box>
                  )}
                  {snippet.text}
                </Box>
              ))}
            </Box>
          ) : (
            <Box component="p" sx={{ m: 0, color: rc("mutedForeground") }}>
              Este bloco não tem trechos para ler.
            </Box>
          )}
        </>
      ) : (
        <Box component="p" sx={{ m: 0, color: rc("mutedForeground") }}>
          {carriesNone ? "A mochila está vazia." : "Espaço livre."} Perto de um
          bloco, aperte E para coletar.
        </Box>
      )}
    </Box>
  );
}

/** The folder face of a block: its name and date. */
function FolderFace({ block }: { block: BackpackBlock }) {
  return (
    <>
      <Box
        component="span"
        sx={{
          fontWeight: 700,
          fontSize: "0.875rem",
          lineHeight: 1.25,
          color: rc("primary"),
          display: "-webkit-box",
          WebkitLineClamp: 3,
          WebkitBoxOrient: "vertical",
          overflow: "hidden",
        }}
      >
        {block.title}
      </Box>
      <Box component="span" sx={{ fontSize: "0.8125rem" }}>
        {block.date}
      </Box>
    </>
  );
}

function folderSx(edge: string) {
  return {
    position: "relative",
    width: SLOT_PX,
    height: SLOT_PX,
    display: "flex",
    flexDirection: "column",
    alignItems: "stretch",
    justifyContent: "space-between",
    gap: 0.5,
    p: 1.25,
    textAlign: "left",
    fontFamily: REPAIR_FONTS.sans,
    color: rc("foreground"),
    borderRadius: `0 ${REPAIR_RADIUS.md} ${REPAIR_RADIUS.md} ${REPAIR_RADIUS.md}`,
    border: `2px solid ${edge}`,
    // The folder's tab, on top of its left edge.
    "&::before": {
      content: '""',
      position: "absolute",
      top: -TAB_PX - 2,
      left: -2,
      width: "45%",
      height: TAB_PX,
      bgcolor: edge,
      borderRadius: `${REPAIR_RADIUS.md} ${REPAIR_RADIUS.md} 0 0`,
    },
  } as const;
}

/** A carried block in its spot. A press on it starts a drag. */
function BlockFolder({
  block,
  chosen,
  lifted,
  onChoose,
  onPress,
}: {
  block: BackpackBlock;
  chosen: boolean;
  lifted: boolean;
  onChoose: () => void;
  onPress: (clientX: number, clientY: number) => void;
}) {
  const edge = chosen ? rc("primary") : rc("primary", 0.45);
  return (
    <ButtonBase
      disableRipple
      aria-pressed={chosen}
      aria-label={`${block.title}, ${block.date}, ${block.theme}, peso ${block.weight}`}
      onClick={onChoose}
      onPointerDown={(e) => {
        if (e.button === 0) onPress(e.clientX, e.clientY);
      }}
      sx={{
        ...folderSx(edge),
        bgcolor: rc("card"),
        // The tint lies over the solid card, so the blurred game never
        // shows through the chosen block.
        ...(chosen && {
          backgroundImage: `linear-gradient(${rc("primary", 0.14)}, ${rc("primary", 0.14)})`,
        }),
        cursor: "grab",
        touchAction: "none",
        userSelect: "none",
        // The block left with the pointer, so its spot shows it is taken.
        opacity: lifted ? 0.3 : 1,
        ...(chosen && cursorOutline(3)),
      }}
    >
      <FolderFace block={block} />
    </ButtonBase>
  );
}

/** A free spot: a dashed square with a plus in the middle. */
function EmptySlot({
  chosen,
  onChoose,
}: {
  chosen: boolean;
  onChoose: () => void;
}) {
  return (
    <ButtonBase
      disableRipple
      aria-pressed={chosen}
      aria-label="Espaço vazio"
      onClick={onChoose}
      sx={{
        width: SLOT_PX,
        height: SLOT_PX,
        borderRadius: REPAIR_RADIUS.md,
        border: `2px dashed ${chosen ? rc("primary", 0.7) : rc("border")}`,
        bgcolor: rc("background", 0.9),
        color: chosen ? rc("primary") : rc("mutedForeground"),
        fontFamily: REPAIR_FONTS.sans,
        fontSize: "2.5rem",
        fontWeight: 300,
        lineHeight: 1,
        ...(chosen && cursorOutline(3)),
      }}
    >
      <Box component="span" aria-hidden>
        +
      </Box>
    </ButtonBase>
  );
}

/**
 * The block under the pointer while it is dragged. Where letting go drops
 * it, it turns amber and says so. Over the bin it shrinks away into it, so
 * the lit bin shows instead.
 */
function HeldBlock({ drag, scale }: { drag: Drag; scale: number }) {
  const edge = drag.drops ? rc("warning") : rc("primary");
  const size = drag.onTrash ? 0 : scale;
  return (
    <Box
      aria-hidden
      sx={{
        position: "fixed",
        left: drag.x,
        top: drag.y,
        transform: `translate(-50%, -50%) scale(${size})`,
        transition: "transform 120ms ease",
        "@media (prefers-reduced-motion: reduce)": { transition: "none" },
        pointerEvents: "none",
        zIndex: UI_LAYERS.PANEL + 1,
        cursor: "grabbing",
      }}
    >
      <Box
        data-testid="backpack-held"
        sx={{
          ...folderSx(edge),
          bgcolor: rc("card"),
          boxShadow: `0 12px 28px -10px ${rc("background")}`,
        }}
      >
        <FolderFace block={drag.block} />
      </Box>
      {drag.drops && !drag.onTrash && (
        <Box
          component="span"
          sx={{
            position: "absolute",
            top: "100%",
            left: 0,
            right: 0,
            mt: 1,
            textAlign: "center",
            fontSize: "0.875rem",
            fontWeight: 700,
            color: rc("warning"),
          }}
        >
          Soltar
        </Box>
      )}
    </Box>
  );
}

/**
 * The bin between the spots, faint until a block is held. It lights up
 * when the held block is over it.
 */
function TrashBin({ held, over }: { held: boolean; over: boolean }) {
  return (
    <Box
      aria-hidden
      sx={{
        position: "absolute",
        left: TRASH.x - TRASH.radius,
        top: TRASH.y - TRASH.radius,
        width: TRASH.radius * 2,
        height: TRASH.radius * 2,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: "50%",
        border: `2px dashed ${over ? rc("warning") : "transparent"}`,
        color: over ? rc("warning") : rc("foreground"),
        opacity: over ? 1 : held ? 0.6 : 0.35,
        transition: "opacity 120ms ease, color 120ms ease",
        pointerEvents: "none",
      }}
    >
      <DeleteOutlinedIcon sx={{ fontSize: 88 }} />
    </Box>
  );
}

/** The panel's keys, drawn in the plain font. */
function KeyHints({ controls }: { controls: Controls }) {
  return (
    <Box
      component="p"
      sx={{
        // Pinned to the bottom, so the triangle centers between the HUDs.
        position: "absolute",
        left: 16,
        right: 16,
        bottom: 24,
        m: 0,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        columnGap: 2.5,
        rowGap: 0.75,
        fontSize: "0.8125rem",
        color: rc("mutedForeground"),
      }}
    >
      {controls.map(([keys, action]) => (
        <Box
          component="span"
          key={action}
          sx={{ display: "inline-flex", alignItems: "center", gap: 0.5 }}
        >
          {keys.map((key) => (
            <Box
              component="kbd"
              key={key}
              sx={{
                minWidth: "1.75em",
                px: 0.75,
                borderRadius: REPAIR_RADIUS.sm,
                border: `1px solid ${rc("border")}`,
                borderBottomWidth: "2px",
                bgcolor: rc("card"),
                fontFamily: REPAIR_FONTS.sans,
                fontSize: "0.75rem",
                fontWeight: 600,
                lineHeight: 1.6,
                color: rc("foreground"),
                textAlign: "center",
              }}
            >
              {key}
            </Box>
          ))}
          {action}
        </Box>
      ))}
    </Box>
  );
}
