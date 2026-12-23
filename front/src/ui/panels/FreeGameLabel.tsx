"use client";

import { Box } from "@mui/material";

import { TERMINAL_FONTS, tc } from "@/ui/terminal/terminalTokens";

const TEXT = "Jogo gratuito";

/**
 * Tells the player the game is free, in the top right corner of the loading
 * screens and of the intro video. That corner is clear of the video's skip
 * button and sound hint, of the loading bar and of the cookie banner.
 */
export function FreeGameLabel() {
  return (
    <Box
      component="span"
      sx={{
        position: "absolute",
        top: 24,
        right: 24,
        fontFamily: TERMINAL_FONTS.sans,
        fontSize: "1.25rem",
        fontWeight: 600,
        lineHeight: 1.2,
        color: tc("foreground"),
        textShadow: `0 1px 4px ${tc("shadow", 0.8)}`,
        pointerEvents: "none",
      }}
    >
      {TEXT}
    </Box>
  );
}
