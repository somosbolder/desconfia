"use client";

import { Box, Stack } from "@mui/material";

import { UI_LAYERS } from "@/ui/theme/tokens";

import { CurrentObjective } from "./CurrentObjective";
import { FloorIndicator } from "./FloorIndicator";
import { PauseButton } from "./PauseButton";

/**
 * The top-right corner of the HUD: the floor and the pause button, then the
 * current objective.
 */
export function TopRightHud() {
  return (
    <Stack
      spacing={1.5}
      useFlexGap
      sx={{
        position: "absolute",
        top: 16,
        right: 16,
        zIndex: UI_LAYERS.HUD,
        alignItems: "flex-end",
        pointerEvents: "none",
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
        <FloorIndicator />
        <PauseButton />
      </Box>
      <CurrentObjective />
    </Stack>
  );
}
