"use client";

import WarningAmberRoundedIcon from "@mui/icons-material/WarningAmberRounded";
import { Box } from "@mui/material";
import { keyframes } from "@mui/material/styles";

import {
  AI_TOKEN_HUD_ICON_SCALE,
  AI_TOKEN_SHEET,
} from "@/game/constants/AiTokenConfig";
import { LayoutConfig } from "@/game/constants/LayoutConfig";
import { rc } from "@/ui/repairs/repairTokens";
import { useGameUIStore } from "@/ui/state/game-ui-store";
import { TERMINAL_FONTS } from "@/ui/terminal/terminalTokens";
import { GAME_UI_TOKENS } from "@/ui/theme/tokens";

const ICON_WIDTH = AI_TOKEN_SHEET.frameWidth * AI_TOKEN_HUD_ICON_SCALE;
const ICON_HEIGHT = AI_TOKEN_SHEET.frameHeight * AI_TOKEN_HUD_ICON_SCALE;

/** What the HUD says while the elevator up asks for more tokens. */
export function shortfallText(missing: number, toFloor: number): string {
  const tokens = missing === 1 ? "token" : "tokens";
  return `SALDO INSUFICIENTE: colete ${missing} ${tokens} para subir ao andar ${toFloor}`;
}

const pop = keyframes`
  0% { transform: scale(1); }
  50% { transform: scale(1.25); }
  100% { transform: scale(1); }
`;

/**
 * The AI tokens Marli has, under the stars: the coin's face, cut from the
 * first frame of its sheet, and `x N`. Hidden in a level without tokens.
 * The coin pops when the count changes. While the elevator up from Marli's
 * floor asks for more, a warning with an icon says how many are missing.
 */
export function AiTokenPanel() {
  const aiTokens = useGameUIStore((s) => s.aiTokens);
  const shortfall = useGameUIStore((s) => s.aiTokenShortfall);
  if (!aiTokens) return null;
  const { balance } = aiTokens;

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-start",
        gap: 0.75,
      }}
    >
      <TokenCount balance={balance} />
      <Box aria-live="polite">
        {shortfall && (
          <Box
            sx={{
              display: "flex",
              alignItems: "flex-start",
              gap: 0.75,
              maxWidth: 260,
              px: 1.5,
              py: 0.75,
              bgcolor: LayoutConfig.COLORS.MAP_BG_CSS,
              border: `1px solid ${rc("destructive")}`,
              borderRadius: `${GAME_UI_TOKENS.radius.small}px`,
              color: rc("destructive"),
              fontFamily: TERMINAL_FONTS.mono,
              fontSize: "0.75rem",
              fontWeight: 600,
              lineHeight: 1.4,
            }}
          >
            <WarningAmberRoundedIcon
              aria-hidden
              sx={{ fontSize: 16, mt: "1px" }}
            />
            {shortfallText(shortfall.missing, shortfall.toFloor)}
          </Box>
        )}
      </Box>
    </Box>
  );
}

function TokenCount({ balance }: { balance: number }) {
  return (
    <Box
      role="status"
      aria-label={`Tokens de IA: ${balance}`}
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1.5,
        px: 2.5,
        py: 1,
        bgcolor: LayoutConfig.COLORS.MAP_BG_CSS,
        borderRadius: `${GAME_UI_TOKENS.radius.small}px`,
        boxShadow: "0px 4px 8px rgba(0, 0, 0, 0.25)",
        color: GAME_UI_TOKENS.colors.textPrimary,
        fontFamily: TERMINAL_FONTS.mono,
        pointerEvents: "none",
      }}
    >
      <Box
        // A new key on each count plays the pop again.
        key={balance}
        aria-hidden
        sx={{
          width: ICON_WIDTH,
          height: ICON_HEIGHT,
          backgroundImage: `url(/assets/${AI_TOKEN_SHEET.path})`,
          backgroundSize: `${ICON_WIDTH * AI_TOKEN_SHEET.frames}px ${ICON_HEIGHT}px`,
          backgroundPosition: "0 0",
          backgroundRepeat: "no-repeat",
          imageRendering: "pixelated",
          animation: balance > 0 ? `${pop} 0.3s ease` : "none",
          "@media (prefers-reduced-motion: reduce)": { animation: "none" },
        }}
      />
      <Box
        component="span"
        sx={{ fontSize: "1.5rem", fontWeight: 600, lineHeight: 1 }}
      >
        x {balance}
      </Box>
    </Box>
  );
}
