"use client";

import { Box } from "@mui/material";

import { type MissionProgress, useGameUIStore } from "@/ui/state/game-ui-store";
import { GAME_UI_TOKENS } from "@/ui/theme/tokens";

import { HUD_CARD_SX, HUD_LABEL_SX } from "./hudCard";

/**
 * The text of the first step not done yet, in the first mission that has
 * one. A step with parts to fill shows how many are filled. Null once every
 * step handed out is done.
 */
export function currentObjective(missions: MissionProgress[]): string | null {
  for (const mission of missions) {
    const step = mission.steps.find((entry) => !entry.done);
    if (!step) continue;
    return step.filled !== undefined && step.total
      ? `${step.filled}/${step.total} ${step.text}`
      : step.text;
  }
  return null;
}

/**
 * The current objective, in one short line under the floor. Hidden while no
 * mission has a step left. A new objective is announced once.
 */
export function CurrentObjective() {
  const objective = useGameUIStore((s) => currentObjective(s.missions));
  if (!objective) return null;

  return (
    <Box
      aria-live="polite"
      sx={{
        ...HUD_CARD_SX,
        display: "flex",
        flexDirection: "column",
        gap: 0.5,
        // Clear of the clock in the middle of the top edge, whose half is
        // 100px wide, on any screen.
        maxWidth: "min(320px, calc(50vw - 136px))",
        pointerEvents: "none",
      }}
    >
      <Box
        component="span"
        sx={{ ...HUD_LABEL_SX, color: GAME_UI_TOKENS.colors.textSecondary }}
      >
        OBJETIVO
      </Box>
      <Box component="span" sx={{ fontSize: "0.875rem", lineHeight: 1.4 }}>
        {objective}
      </Box>
    </Box>
  );
}
