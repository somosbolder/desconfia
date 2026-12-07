"use client";

import PauseRoundedIcon from "@mui/icons-material/PauseRounded";
import { IconButton } from "@mui/material";

import { LayoutConfig } from "@/game/constants/LayoutConfig";
import { usePauseAllowed } from "@/ui/pause/pauseRules";
import { useGameUIStore } from "@/ui/state/game-ui-store";
import { GAME_UI_TOKENS } from "@/ui/theme/tokens";

import { HUD_CARD_SX } from "./hudCard";

/** Opens the pause menu, as ESC does. Off while another panel holds the game. */
export function PauseButton() {
  const allowed = usePauseAllowed();
  const setPauseOpen = useGameUIStore((s) => s.setPauseOpen);

  return (
    <IconButton
      aria-label="Pausar"
      disabled={!allowed}
      onClick={(event) => {
        setPauseOpen(true);
        // A mouse click leaves no focus behind, so SPACE jumps after the
        // pause instead of pressing the button again.
        if (event.detail > 0) event.currentTarget.blur();
      }}
      sx={{
        ...HUD_CARD_SX,
        px: 1,
        pointerEvents: "auto",
        "&:hover": { bgcolor: LayoutConfig.COLORS.MAP_BG_CSS, opacity: 0.9 },
        "&.Mui-disabled": {
          bgcolor: LayoutConfig.COLORS.MAP_BG_CSS,
          color: GAME_UI_TOKENS.colors.textSecondary,
          opacity: 0.6,
        },
        "&:focus-visible": {
          outline: `2px solid ${GAME_UI_TOKENS.colors.accentGold}`,
          outlineOffset: 2,
        },
      }}
    >
      <PauseRoundedIcon aria-hidden />
    </IconButton>
  );
}
