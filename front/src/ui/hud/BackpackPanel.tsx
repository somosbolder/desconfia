"use client";

import HelpOutlineRoundedIcon from "@mui/icons-material/HelpOutlineRounded";
import { Box, ButtonBase } from "@mui/material";

import { EventBus } from "@/shared/events/event-bus";
import { REPAIR_RADIUS, rc } from "@/ui/repairs/repairTokens";
import { useGameUIStore } from "@/ui/state/game-ui-store";

import { HUD_CARD_SX } from "./hudCard";

const SLOT_PX = 14;
const ICON_SRC = "/assets/misc/backpack-brown.png";
// Twice the 32px art, so each of its pixels stays square.
const ICON_PX = 64;

/**
 * Weight Marli carries over what she carries without losing her jump. One
 * square per weight unit, split after the capacity. Overloaded, the squares
 * turn red and the text says so, so color is not the only sign. A click
 * asks the game to open the backpack, like TAB. The button beside it asks
 * for the backpack tutorial again. Hidden on a floor where it does not
 * open.
 */
export function BackpackPanel() {
  const backpack = useGameUIStore((s) => s.backpack);
  const usable = useGameUIStore((s) => s.backpackUsable);
  if (!backpack || !usable) return null;

  const { weight, capacity } = backpack;
  const overloaded = weight > capacity;
  const color = overloaded ? rc("destructive") : rc("primary");
  const slots = Array.from({ length: Math.max(weight, capacity) }, (_, i) => i);

  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1,
        pointerEvents: "none",
      }}
    >
      <Box
        role="status"
        aria-label={`Mochila: carga ${weight} de ${capacity}${overloaded ? ", salto reduzido" : ""}`}
        sx={{
          position: "relative",
          display: "flex",
          alignItems: "center",
          gap: 1,
          "&:hover img": { filter: "brightness(1.2)" },
          "&:hover [data-backpack-weight]": {
            outline: `2px solid ${rc("primary", 0.6)}`,
          },
        }}
      >
        <Box
          component="img"
          src={ICON_SRC}
          alt=""
          sx={{
            width: ICON_PX,
            height: ICON_PX,
            imageRendering: "pixelated",
            filter: "drop-shadow(0px 4px 4px rgba(0, 0, 0, 0.25))",
          }}
        />
        <Box
          data-backpack-weight
          sx={{
            ...HUD_CARD_SX,
            display: "flex",
            alignItems: "center",
            gap: 1.5,
          }}
        >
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
        </Box>
        <ButtonBase
          aria-label="Abrir mochila"
          // Out of the tab order and never focused by a click: a focused
          // button would take the SPACE that makes Marli jump. TAB opens it
          // from the keyboard.
          tabIndex={-1}
          disableRipple
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => EventBus.emit("backpack:open-requested", undefined)}
          sx={{ position: "absolute", inset: 0, pointerEvents: "auto" }}
        />
      </Box>
      <ButtonBase
        aria-label="Como usar a mochila"
        title="Como usar a mochila"
        // Kept out of focus like the backpack button, for the same SPACE.
        tabIndex={-1}
        disableRipple
        onMouseDown={(e) => e.preventDefault()}
        onClick={() =>
          EventBus.emit("backpack-tutorial:open-requested", undefined)
        }
        sx={{
          ...HUD_CARD_SX,
          px: 1,
          pointerEvents: "auto",
          "&:hover": { outline: `2px solid ${rc("primary", 0.6)}` },
        }}
      >
        <HelpOutlineRoundedIcon aria-hidden />
      </ButtonBase>
    </Box>
  );
}
