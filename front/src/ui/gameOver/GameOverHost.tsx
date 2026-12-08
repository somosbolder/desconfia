"use client";

import { Box } from "@mui/material";
import { useCallback } from "react";

import { EventBus } from "@/shared/events/event-bus";
import { RepairButton } from "@/ui/repairs/primitives";
import { takeKey, useJustOpened, useRepairKeys } from "@/ui/repairs/RepairKeys";
import { RepairModal } from "@/ui/repairs/RepairModal";
import { REPAIR_FONTS, rc } from "@/ui/repairs/repairTokens";
import { useGameUIStore } from "@/ui/state/game-ui-store";

const TITLE = "MISSÃO NÃO CONCLUÍDA";
// UI-16 in the Mini-GDD of Fase 2.
const MESSAGE = "TEMPO ESGOTADO: tente outra estratégia e revise o contexto.";
const RETRY = "TENTAR NOVAMENTE";

/**
 * The clock ran out. It has no close button and ignores ESC. Its button
 * hands the retry to the game, which starts the level over at full time.
 */
export function GameOverHost() {
  const gameOver = useGameUIStore((s) => s.gameOver);
  const closeGameOver = useGameUIStore((s) => s.closeGameOver);

  const retry = useCallback(() => {
    closeGameOver();
    EventBus.emit("game-over:retry", undefined);
  }, [closeGameOver]);

  if (!gameOver) return null;

  return (
    <RepairModal label={TITLE} fitContent>
      <GameOverPanel onRetry={retry} />
    </RepairModal>
  );
}

function GameOverPanel({ onRetry }: { onRetry: () => void }) {
  // Only ENTER: SPACE and E advance dialogues, and a press meant for one
  // would skip the panel. ENTER advances them too, so it waits a moment.
  const justOpened = useJustOpened();
  useRepairKeys((e) => {
    if (e.key !== "Enter") return false;
    takeKey(e);
    if (!e.repeat && !justOpened.current) onRetry();
    return true;
  });

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 2.5,
        textAlign: "center",
        py: 1,
      }}
    >
      <Box
        component="h2"
        sx={{
          m: 0,
          fontFamily: REPAIR_FONTS.display,
          fontSize: "1.75rem",
          fontWeight: 700,
        }}
      >
        {TITLE}
      </Box>
      <Box
        aria-hidden
        sx={{
          fontFamily: REPAIR_FONTS.mono,
          fontSize: "3rem",
          fontWeight: 700,
          lineHeight: 1,
          color: rc("destructive"),
        }}
      >
        00:00
      </Box>
      <Box
        component="p"
        sx={{ m: 0, fontSize: "1.125rem", color: rc("mutedForeground") }}
      >
        {MESSAGE}
      </Box>
      <RepairButton onClick={onRetry}>{RETRY}</RepairButton>
    </Box>
  );
}
