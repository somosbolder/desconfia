"use client";

import { Box, ButtonBase } from "@mui/material";
import { useCallback, useState } from "react";

import { EventBus } from "@/shared/events/event-bus";
import type { BackpackBlock, BackpackState } from "@/shared/events/game-events";
import { RepairButton } from "@/ui/repairs/primitives";
import { takeKey, useRepairKeys } from "@/ui/repairs/RepairKeys";
import { RepairModal } from "@/ui/repairs/RepairModal";
import {
  cursorOutline,
  labelXs,
  REPAIR_FONTS,
  REPAIR_RADIUS,
  rc,
} from "@/ui/repairs/repairTokens";
import { useGameUIStore } from "@/ui/state/game-ui-store";

const TITLE = "Mochila";
/** Blocks per row of the backpack. W and S move a whole row. */
const COLUMNS = 3;
const TAB_PX = 10;
/** How far the header rises into the close button's row, and room left for it. */
const HEADER_LIFT_PX = 14;
const CLOSE_BUTTON_ROOM_PX = 36;
/**
 * Height of the blocks and their snippets, about two rows of squares. It
 * stays the same whatever block is chosen, and a longer column scrolls.
 */
const BODY_HEIGHT_PX = 340;

const CONTROLS: [keys: string[], action: string][] = [
  [["W", "A", "S", "D"], "escolher"],
  [["ENTER"], "soltar"],
  [["TAB"], "fechar"],
];
const EMPTY_CONTROLS: [keys: string[], action: string][] = [
  [["TAB"], "fechar"],
];

// The terminal's small labels, in its plain font: the pixel one is hard to
// read at this size.
const smallLabel = { ...labelXs, fontFamily: REPAIR_FONTS.sans } as const;

/**
 * The backpack the game opened through the UI store. It shows the blocks
 * Marli carries as squares with their labels, the snippets of the chosen
 * one, and drops it at her feet. The drop and the closing go back to the
 * game through the EventBus.
 */
export function BackpackHost() {
  const open = useGameUIStore((s) => s.backpackOpen);
  const backpack = useGameUIStore((s) => s.backpack);
  const closeBackpack = useGameUIStore((s) => s.closeBackpack);

  const close = useCallback(() => {
    closeBackpack();
    EventBus.emit("backpack:close", undefined);
  }, [closeBackpack]);

  const drop = useCallback((blockId: string) => {
    EventBus.emit("backpack:drop", { blockId });
  }, []);

  if (!open || !backpack) return null;

  return (
    <RepairModal
      label={TITLE}
      closeLabel="Fechar mochila"
      onClose={close}
      fitContent
    >
      <BackpackContent backpack={backpack} onDrop={drop} onClose={close} />
    </RepairModal>
  );
}

function BackpackContent({
  backpack,
  onDrop,
  onClose,
}: {
  backpack: BackpackState;
  onDrop: (blockId: string) => void;
  onClose: () => void;
}) {
  const { blocks, weight, capacity } = backpack;
  const [chosen, setChosen] = useState(0);
  // A drop shortens the list, so the choice stays on a block that is left.
  const index = Math.min(chosen, blocks.length - 1);
  const block = blocks[index];
  const overloaded = weight > capacity;
  // The free room shows as empty squares, so the capacity is visible.
  const emptySlots = Math.max(capacity - blocks.length, 0);

  const move = (step: number) =>
    setChosen(Math.min(Math.max(index + step, 0), blocks.length - 1));

  useRepairKeys((e) => {
    const key = e.key.toLowerCase();
    if (key === "tab") {
      takeKey(e);
      onClose();
      return true;
    }
    if (!block) return false;
    const step = {
      a: -1,
      arrowleft: -1,
      d: 1,
      arrowright: 1,
      w: -COLUMNS,
      arrowup: -COLUMNS,
      s: COLUMNS,
      arrowdown: COLUMNS,
    }[key];
    if (step !== undefined) {
      takeKey(e);
      move(step);
      return true;
    }
    if (key === "enter" || key === " ") {
      takeKey(e);
      if (!e.repeat) onDrop(block.id);
      return true;
    }
    return false;
  });

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        gap: 2.5,
        fontFamily: REPAIR_FONTS.sans,
      }}
    >
      <Box
        component="header"
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1,
          // RepairModal leaves its top padding to the close button. The
          // header moves up into that row and stops short of the button,
          // so the load sits right next to it.
          mt: `-${HEADER_LIFT_PX}px`,
          pr: `${CLOSE_BUTTON_ROOM_PX}px`,
          pb: 1.5,
          borderBottom: `1px solid ${rc("border")}`,
        }}
      >
        <Box
          component="h2"
          sx={{
            m: 0,
            fontSize: "1.5rem",
            fontWeight: 700,
            letterSpacing: "0.04em",
            textTransform: "uppercase",
          }}
        >
          {TITLE}
        </Box>
        <Box
          component="p"
          data-testid="backpack-load"
          sx={{
            m: 0,
            fontWeight: 700,
            color: overloaded ? rc("destructive") : rc("primary"),
          }}
        >
          CARGA {weight}/{capacity}
          {overloaded && " · SALTO REDUZIDO"}
        </Box>
      </Box>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
          gridAutoRows: "minmax(0, 1fr)",
          height: BODY_HEIGHT_PX,
          gap: 3,
        }}
      >
        <Box
          component="ul"
          aria-label="Blocos na mochila"
          sx={{
            m: 0,
            overflowY: "auto",
            // Room for the folder tabs and the keyboard cursor.
            p: 0.5,
            pt: `${TAB_PX + 4}px`,
            listStyle: "none",
            display: "grid",
            gridTemplateColumns: `repeat(${COLUMNS}, 1fr)`,
            alignContent: "start",
            columnGap: 1.5,
            rowGap: `${TAB_PX + 12}px`,
          }}
        >
          {blocks.map((b, i) => (
            <li key={b.id}>
              <BlockSquare
                block={b}
                chosen={i === index}
                onChoose={() => setChosen(i)}
              />
            </li>
          ))}
          {Array.from({ length: emptySlots }, (_, i) => (
            <Box
              component="li"
              // biome-ignore lint/suspicious/noArrayIndexKey: empty slots have no identity
              key={i}
              aria-label="Espaço vazio"
              sx={{
                aspectRatio: "1",
                borderRadius: REPAIR_RADIUS.md,
                border: `2px dashed ${rc("border")}`,
              }}
            />
          ))}
        </Box>

        {block ? (
          <Box
            component="section"
            aria-label={`Trechos de ${block.title}`}
            sx={{ overflowY: "auto", pr: 1 }}
          >
            <Box component="h3" sx={{ ...smallLabel, mt: 0, mb: 1.5 }}>
              Trechos do bloco
            </Box>
            {block.snippets.length > 0 ? (
              <Box
                component="ul"
                sx={{ m: 0, p: 0, listStyle: "none", display: "grid", gap: 1 }}
              >
                {block.snippets.map((snippet) => (
                  <Box
                    component="li"
                    key={snippet.id}
                    sx={{
                      px: 1.5,
                      py: 1,
                      borderRadius: REPAIR_RADIUS.md,
                      border: `1px solid ${rc("border")}`,
                      bgcolor: rc("card"),
                    }}
                  >
                    {snippet.label && (
                      <Box
                        component="span"
                        sx={{ ...smallLabel, display: "block", mb: 0.25 }}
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
            {block.source && (
              <Box
                component="p"
                sx={{
                  mt: 1.5,
                  mb: 0,
                  fontSize: "0.875rem",
                  color: rc("mutedForeground"),
                }}
              >
                Fonte: {block.source}
              </Box>
            )}
            <RepairButton
              variant="ghost"
              onClick={() => onDrop(block.id)}
              sx={{ mt: 2, fontFamily: REPAIR_FONTS.sans }}
            >
              Soltar bloco
            </RepairButton>
          </Box>
        ) : (
          <Box component="p" sx={{ m: 0, color: rc("mutedForeground") }}>
            A mochila está vazia. Perto de um bloco, aperte E para coletar.
          </Box>
        )}
      </Box>

      <KeyHints controls={block ? CONTROLS : EMPTY_CONTROLS} />
    </Box>
  );
}

/** A block as a square folder, with its label inside. */
function BlockSquare({
  block,
  chosen,
  onChoose,
}: {
  block: BackpackBlock;
  chosen: boolean;
  onChoose: () => void;
}) {
  const edge = chosen ? rc("primary") : rc("primary", 0.45);
  return (
    <ButtonBase
      aria-pressed={chosen}
      aria-label={`${block.title}, ${block.date}, ${block.theme}, peso ${block.weight}`}
      onClick={onChoose}
      sx={{
        position: "relative",
        width: "100%",
        aspectRatio: "1",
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
        bgcolor: chosen ? rc("primary", 0.14) : rc("card"),
        ...(chosen && cursorOutline(3)),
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
      }}
    >
      <Box
        component="span"
        sx={{
          fontWeight: 700,
          fontSize: "0.9375rem",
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
      <Box component="span" sx={{ fontSize: "0.8125rem", lineHeight: 1.35 }}>
        <Box component="span" sx={{ display: "block" }}>
          {block.date}
        </Box>
        <Box
          component="span"
          sx={{ display: "block", color: rc("foreground", 0.8) }}
        >
          {block.theme}
        </Box>
        <Box component="span" sx={{ ...smallLabel, display: "block", mt: 0.5 }}>
          peso {block.weight}
        </Box>
      </Box>
    </ButtonBase>
  );
}

/** The panel's keys, drawn in the plain font. */
function KeyHints({
  controls,
}: {
  controls: [keys: string[], action: string][];
}) {
  return (
    <Box
      component="p"
      sx={{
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
