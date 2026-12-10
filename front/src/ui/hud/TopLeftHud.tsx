"use client";

import { Stack } from "@mui/material";

import { AiTokenPanel } from "@/ui/hud/AiTokenPanel";
import { BackpackPanel } from "@/ui/hud/BackpackPanel";
import { BossHealthPanel } from "@/ui/hud/BossHealthPanel";
import { ScorePanel } from "@/ui/hud/ScorePanel";
import { UI_LAYERS } from "@/ui/theme/tokens";

/**
 * The top-left corner of the HUD: the stars, then the AI tokens, then the
 * life of the boss while one fights, then the backpack. Each hides when it
 * has nothing to show, and the next moves up.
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
      <BossHealthPanel />
      <BackpackPanel />
    </Stack>
  );
}
