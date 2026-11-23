"use client";

import { Stack } from "@mui/material";

import { AiTokenPanel } from "@/ui/hud/AiTokenPanel";
import { BackpackPanel } from "@/ui/hud/BackpackPanel";
import { ScorePanel } from "@/ui/hud/ScorePanel";
import { UI_LAYERS } from "@/ui/theme/tokens";

/**
 * The top-left corner of the HUD: the stars, then the AI tokens, then the
 * backpack. Each hides in a level without it, and the next moves up.
 */
export function TopLeftHud() {
  return (
    <Stack
      spacing={1.5}
      useFlexGap
      sx={{
        position: "absolute",
        top: 16,
        left: 16,
        zIndex: UI_LAYERS.HUD,
        alignItems: "flex-start",
        pointerEvents: "none",
      }}
    >
      <ScorePanel />
      <AiTokenPanel />
      <BackpackPanel />
    </Stack>
  );
}
