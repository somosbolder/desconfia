"use client";

import { Box } from "@mui/material";
import { useRef } from "react";

import type { BadgeConfig } from "@/game/types/BadgeTypes";
import { badgeIconPath, TEMP_SHOW_ALL_BADGES } from "@/lib/badgeCatalog";
import { useCanvasViewport } from "@/ui/hooks/useCanvasViewport";
import { CanvasViewportLayer } from "@/ui/panels/CanvasViewportLayer";
import { useFocusOnMount, useMenuKeys } from "@/ui/pause/menuKeys";
import { RepairButton } from "@/ui/repairs/primitives";
import {
  labelXs,
  REPAIR_ANIMATIONS,
  REPAIR_FONTS,
  REPAIR_RADIUS,
  REPAIR_SHADOWS,
  rc,
} from "@/ui/repairs/repairTokens";
import { UI_LAYERS } from "@/ui/theme/tokens";
import { useGameUIStore } from "../state/game-ui-store";

const TITLE = "CONQUISTAS";
const CLOSE_HINT = "Aperte ESC para voltar ao jogo.";
const CLOSE = "FECHAR";
const RETRY = "TENTAR DE NOVO";
const LOCKED = "Bloqueada";

/** The badge art is 39 px, so twice that keeps its pixels whole. */
const ICON_SIZE = 78;

/** What the header says about the player's badges. */
export function unlockedSummary(unlocked: number, total: number): string {
  return `${unlocked} de ${total} ${total === 1 ? "conquista" : "conquistas"}`;
}

/**
 * The badge panel, opened by E in front of the office board. It lists every
 * badge with its name and description, the locked ones dimmed. While it is
 * open the player stands still. ESC or FECHAR close it, and TAB moves
 * between its buttons and never leaves it.
 */
export default function BadgeGalleryPanel() {
  const open = useGameUIStore((s) => s.badgeGalleryOpen);
  if (!open) return null;
  return <BadgePanel />;
}

function BadgePanel() {
  const viewport = useCanvasViewport();
  const setOpen = useGameUIStore((s) => s.setBadgeGalleryOpen);
  const badges = useGameUIStore((s) => s.badges);
  const unlockedBadgeIds = useGameUIStore((s) => s.unlockedBadgeIds);
  const badgeError = useGameUIStore((s) => s.badgeError);
  const loadBadgeData = useGameUIStore((s) => s.loadBadgeData);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useFocusOnMount<HTMLButtonElement>();

  const close = () => setOpen(false);
  useMenuKeys(panelRef, close);

  const isUnlocked = (badge: BadgeConfig) =>
    TEMP_SHOW_ALL_BADGES || unlockedBadgeIds.includes(badge.id);
  const unlockedCount = badges.filter(isUnlocked).length;

  return (
    <CanvasViewportLayer viewport={viewport}>
      <Box
        sx={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          bgcolor: "rgba(0, 0, 0, 0.6)",
          pointerEvents: "auto",
          zIndex: UI_LAYERS.PANEL,
        }}
      >
        <Box
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label={TITLE}
          sx={{
            width: "min(92%, 820px)",
            maxHeight: "92%",
            display: "flex",
            flexDirection: "column",
            gap: 3,
            p: { xs: 2.5, md: 3.5 },
            bgcolor: rc("surface"),
            color: rc("foreground"),
            border: `1px solid ${rc("border")}`,
            borderRadius: REPAIR_RADIUS.lg,
            boxShadow: `${REPAIR_SHADOWS.panel}, 0 0 32px -12px ${rc("primary")}`,
            fontFamily: REPAIR_FONTS.sans,
            animation: REPAIR_ANIMATIONS.rise,
          }}
        >
          <Box sx={{ textAlign: "center" }}>
            <Box
              component="h2"
              sx={{
                m: 0,
                fontFamily: REPAIR_FONTS.display,
                fontSize: "1.5rem",
                fontWeight: 700,
                letterSpacing: "0.06em",
              }}
            >
              {TITLE}
            </Box>
            <Box
              component="p"
              sx={{ m: 0, mt: 0.75, color: rc("mutedForeground") }}
            >
              {badgeError
                ? CLOSE_HINT
                : `${unlockedSummary(unlockedCount, badges.length)}. ${CLOSE_HINT}`}
            </Box>
          </Box>

          {badgeError ? (
            <Box
              role="alert"
              sx={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 1.5,
                p: 1.5,
                border: `1px solid ${rc("destructive", 0.5)}`,
                borderRadius: REPAIR_RADIUS.md,
                bgcolor: rc("destructive", 0.08),
              }}
            >
              <Box component="p" sx={{ m: 0 }}>
                {badgeError}
              </Box>
              <RepairButton
                variant="ghost"
                onClick={() => void loadBadgeData()}
              >
                {RETRY}
              </RepairButton>
            </Box>
          ) : (
            <Box
              component="ul"
              aria-label={TITLE}
              sx={{
                m: 0,
                p: 0,
                pr: 0.5,
                listStyle: "none",
                overflowY: "auto",
                display: "grid",
                gridTemplateColumns: {
                  xs: "1fr",
                  sm: "repeat(2, minmax(0, 1fr))",
                },
                gap: 1.25,
              }}
            >
              {badges.map((badge) => (
                <BadgeItem
                  key={badge.id}
                  badge={badge}
                  unlocked={isUnlocked(badge)}
                />
              ))}
            </Box>
          )}

          <RepairButton ref={closeRef} onClick={close}>
            {CLOSE}
          </RepairButton>
        </Box>
      </Box>
    </CanvasViewportLayer>
  );
}

function BadgeItem({
  badge,
  unlocked,
}: {
  badge: BadgeConfig;
  unlocked: boolean;
}) {
  return (
    <Box
      component="li"
      aria-label={unlocked ? badge.name : `${badge.name}, ${LOCKED}`}
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1.75,
        p: 1.5,
        border: `1px ${unlocked ? "solid" : "dashed"} ${rc("border")}`,
        borderRadius: REPAIR_RADIUS.md,
        bgcolor: unlocked ? rc("card") : "transparent",
      }}
    >
      <Box
        component="img"
        src={`/assets/${badgeIconPath(badge.icon_key)}`}
        alt=""
        sx={{
          flexShrink: 0,
          width: ICON_SIZE,
          height: ICON_SIZE,
          imageRendering: "pixelated",
          filter: unlocked ? "none" : "grayscale(1)",
          opacity: unlocked ? 1 : 0.3,
        }}
      />
      <Box sx={{ minWidth: 0 }}>
        <Box
          component="h3"
          sx={{
            m: 0,
            fontFamily: REPAIR_FONTS.display,
            fontSize: "1rem",
            fontWeight: 700,
            color: unlocked ? rc("foreground") : rc("mutedForeground"),
          }}
        >
          {badge.name}
        </Box>
        {!unlocked && (
          <Box component="span" sx={{ ...labelXs, display: "block", mt: 0.25 }}>
            {LOCKED}
          </Box>
        )}
        <Box
          component="p"
          sx={{
            m: 0,
            mt: 0.5,
            fontSize: "0.875rem",
            lineHeight: 1.45,
            color: rc("mutedForeground"),
          }}
        >
          {badge.description}
        </Box>
      </Box>
    </Box>
  );
}
