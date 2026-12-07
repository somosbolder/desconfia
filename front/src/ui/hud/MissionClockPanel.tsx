"use client";

import WarningAmberRoundedIcon from "@mui/icons-material/WarningAmberRounded";
import { Box } from "@mui/material";

import { LayoutConfig } from "@/game/constants/LayoutConfig";
import { formatClock } from "@/game/systems/missionClock";
import {
  labelXs,
  REPAIR_ANIMATIONS,
  REPAIR_FONTS,
  REPAIR_RADIUS,
  REPAIR_SHADOWS,
  rc,
} from "@/ui/repairs/repairTokens";
import { useGameUIStore } from "@/ui/state/game-ui-store";
import { UI_LAYERS } from "@/ui/theme/tokens";

const LABEL = "RESTABELECER ENERGIA";
const CRITICAL_LABEL = "TEMPO CRÍTICO";

/**
 * Time left on a timed level, at the top of the screen, in the look of the
 * repair terminals. Hidden on a level without a clock. Critical time shows
 * an icon and a label, not only a color, and the label is announced once
 * when it appears.
 */
export function MissionClockPanel() {
  const clock = useGameUIStore((s) => s.missionClock);

  if (!clock) return null;

  const time = formatClock(clock.remainingMs);
  const tone = clock.critical ? "destructive" : "primary";

  return (
    <Box
      sx={{
        position: "absolute",
        top: 16,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: UI_LAYERS.HUD,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 0.5,
        minWidth: 200,
        px: 2.5,
        py: 1.25,
        bgcolor: rc("surface", 0.92),
        color: rc("foreground"),
        border: `1px solid ${clock.critical ? rc("destructive") : rc("border")}`,
        borderRadius: REPAIR_RADIUS.lg,
        boxShadow: clock.critical
          ? `${REPAIR_SHADOWS.panel}, 0 0 24px -6px ${rc("destructive")}`
          : REPAIR_SHADOWS.panel,
        fontFamily: REPAIR_FONTS.sans,
        pointerEvents: "none",
      }}
    >
      <Box
        component="span"
        sx={{
          ...labelXs,
          fontFamily: LayoutConfig.FONTS.BODY,
          display: "flex",
          alignItems: "center",
          gap: 1,
          fontSize: "0.6875rem",
        }}
      >
        <Box
          aria-hidden
          sx={{
            width: 6,
            height: 6,
            borderRadius: "50%",
            bgcolor: rc(tone),
            animation: REPAIR_ANIMATIONS.pulse,
            "@media (prefers-reduced-motion: reduce)": { animation: "none" },
          }}
        />
        {LABEL}
      </Box>
      <Box
        role="timer"
        aria-label={`Tempo restante: ${time}`}
        sx={{
          fontFamily: LayoutConfig.FONTS.BODY,
          fontSize: "2rem",
          fontWeight: 600,
          lineHeight: 1,
          letterSpacing: "0.04em",
          fontVariantNumeric: "tabular-nums",
          color: clock.critical ? rc("destructive") : rc("foreground"),
        }}
      >
        {time}
      </Box>
      <Box aria-live="polite">
        {clock.critical && (
          <Box
            component="span"
            sx={{
              ...labelXs,
              display: "flex",
              alignItems: "center",
              gap: 0.5,
              fontSize: "0.6875rem",
              fontWeight: 600,
              color: rc("destructive"),
            }}
          >
            <WarningAmberRoundedIcon aria-hidden sx={{ fontSize: 14 }} />
            {CRITICAL_LABEL}
          </Box>
        )}
      </Box>
    </Box>
  );
}
