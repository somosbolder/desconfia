"use client";

import { Box } from "@mui/material";

import { LayoutConfig } from "@/game/constants/LayoutConfig";
import { REPAIR_FONTS, REPAIR_RADIUS, rc } from "@/ui/repairs/repairTokens";
import { useGameUIStore } from "@/ui/state/game-ui-store";
import { GAME_UI_TOKENS, UI_LAYERS } from "@/ui/theme/tokens";

/** Below the ScorePanel, which takes the top-left corner. */
const TOP_PX = 84;
const SLOT_PX = 14;

/**
 * Weight Marli carries over what she carries without losing her jump. One
 * square per weight unit, split after the capacity. Overloaded, the squares
 * turn red and the text says so, so color is not the only sign.
 */
export function BackpackPanel() {
  const backpack = useGameUIStore((s) => s.backpack);
  if (!backpack) return null;

  const { weight, capacity } = backpack;
  const overloaded = weight > capacity;
  const color = overloaded ? rc("destructive") : rc("primary");
  const slots = Array.from({ length: Math.max(weight, capacity) }, (_, i) => i);

  return (
    <Box
      role="status"
      aria-label={`Mochila: carga ${weight} de ${capacity}${overloaded ? ", salto reduzido" : ""}`}
      sx={{
        position: "absolute",
        top: TOP_PX,
        left: 16,
        zIndex: UI_LAYERS.HUD,
        display: "flex",
        alignItems: "center",
        gap: 1.5,
        px: 2,
        py: 1,
        bgcolor: LayoutConfig.COLORS.MAP_BG_CSS,
        borderRadius: `${GAME_UI_TOKENS.radius.small}px`,
        boxShadow: "0px 4px 8px rgba(0, 0, 0, 0.25)",
        fontFamily: REPAIR_FONTS.sans,
        color: GAME_UI_TOKENS.colors.textPrimary,
        pointerEvents: "none",
      }}
    >
      <Box
        component="span"
        sx={{ fontSize: "0.75rem", letterSpacing: "0.14em" }}
      >
        MOCHILA
      </Box>
      <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
        {slots.map((slot) => (
          <Box
            key={slot}
            data-testid="backpack-slot"
            sx={{
              width: SLOT_PX,
              height: SLOT_PX,
              border: `2px solid ${color}`,
              bgcolor: slot < weight ? color : "transparent",
              borderRadius: REPAIR_RADIUS.sm,
              // The capacity ends here, so what follows is overload.
              ...(overloaded && slot === capacity - 1 && { mr: 1 }),
            }}
          />
        ))}
      </Box>
      <Box component="span" sx={{ color, fontWeight: 700 }}>
        {weight}/{capacity}
      </Box>
      {overloaded && (
        <Box component="span" sx={{ color, fontSize: "0.8125rem" }}>
          salto reduzido
        </Box>
      )}
      <Box
        component="span"
        sx={{ fontSize: "0.75rem", color: GAME_UI_TOKENS.colors.textSecondary }}
      >
        [Q] abrir
      </Box>
    </Box>
  );
}
