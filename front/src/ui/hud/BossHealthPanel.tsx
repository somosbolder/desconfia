"use client";

import { Box } from "@mui/material";
import { keyframes } from "@mui/material/styles";

import { BOSS } from "@/game/objects/BossConfig";
import { rc } from "@/ui/repairs/repairTokens";
import { useGameUIStore } from "@/ui/state/game-ui-store";

import { HUD_CARD_SX } from "./hudCard";

/** The boss's art at a third of its size: 45x29 px. */
const ICON_WIDTH = 45;
const ICON_HEIGHT = 29;
const PIP_SIZE = 14;

const shake = keyframes`
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-3px); }
  75% { transform: translateX(3px); }
`;

/**
 * The life of the boss Marli fights, under the AI tokens: its art and one
 * pip per hit it still takes, filled, then one empty pip per hit it took.
 * The art shakes on each hit. Hidden while no boss fights.
 */
export function BossHealthPanel() {
  const bossHealth = useGameUIStore((s) => s.bossHealth);
  if (!bossHealth) return null;
  const { remaining, total } = bossHealth;

  return (
    <Box
      role="status"
      aria-label={`Vida do chefe: ${remaining} de ${total}`}
      sx={{
        ...HUD_CARD_SX,
        display: "flex",
        alignItems: "center",
        gap: 1.5,
        pointerEvents: "none",
      }}
    >
      <Box
        // A new key on each hit plays the shake again.
        key={remaining}
        aria-hidden
        sx={{
          width: ICON_WIDTH,
          height: ICON_HEIGHT,
          backgroundImage: `url(/assets/${BOSS.TEXTURE.path})`,
          backgroundSize: "contain",
          backgroundRepeat: "no-repeat",
          imageRendering: "pixelated",
          animation: remaining < total ? `${shake} 0.3s ease` : "none",
          "@media (prefers-reduced-motion: reduce)": { animation: "none" },
        }}
      />
      <Box aria-hidden sx={{ display: "flex", gap: 0.75 }}>
        {Array.from({ length: total }, (_, i) => (
          <Box
            // biome-ignore lint/suspicious/noArrayIndexKey: the pips are fixed and keep their order.
            key={i}
            data-filled={i < remaining}
            sx={{
              width: PIP_SIZE,
              height: PIP_SIZE,
              borderRadius: "50%",
              border: `2px solid ${rc("destructive")}`,
              bgcolor: i < remaining ? rc("destructive") : "transparent",
              transition: "background-color 0.2s ease",
            }}
          />
        ))}
      </Box>
    </Box>
  );
}
