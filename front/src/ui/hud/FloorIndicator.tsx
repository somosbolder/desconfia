"use client";

import { Box } from "@mui/material";

import { useGameUIStore } from "@/ui/state/game-ui-store";

import { HUD_CARD_SX, HUD_LABEL_SX } from "./hudCard";

/** The floor Marli is on, out of the level's floors. Hidden without floors. */
export function FloorIndicator() {
  const playerFloor = useGameUIStore((s) => s.playerFloor);
  if (!playerFloor) return null;
  const { floor, total } = playerFloor;

  return (
    <Box
      role="status"
      aria-label={`Andar ${floor} de ${total}`}
      sx={{
        ...HUD_CARD_SX,
        display: "flex",
        alignItems: "baseline",
        gap: 1,
        pointerEvents: "none",
      }}
    >
      <Box component="span" sx={HUD_LABEL_SX}>
        ANDAR
      </Box>
      <Box
        component="span"
        sx={{
          fontSize: "1.25rem",
          fontWeight: 600,
          lineHeight: 1,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {floor}/{total}
      </Box>
    </Box>
  );
}
