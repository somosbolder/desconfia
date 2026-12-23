"use client";

import { Box } from "@mui/material";
import { keyframes } from "@mui/material/styles";
import { useEffect } from "react";

import type { BadgeConfig } from "@/game/types/BadgeTypes";
import { BADGE_CATALOG, badgeIconPath } from "@/lib/badgeCatalog";
import { useCanvasViewport } from "@/ui/hooks/useCanvasViewport";
import { CanvasViewportLayer } from "@/ui/panels/CanvasViewportLayer";
import {
  labelXs,
  REPAIR_ANIMATIONS,
  REPAIR_FONTS,
  REPAIR_RADIUS,
  REPAIR_SHADOWS,
  rc,
} from "@/ui/repairs/repairTokens";
import { useDialogueStore } from "@/ui/state/dialogue-store";
import { useGameUIStore } from "@/ui/state/game-ui-store";
import { UI_LAYERS } from "@/ui/theme/tokens";

/** How long one badge stays on screen, in ms. */
const BASE_MS = 4000;
/** More time for each badge past the first, so each name can be read. */
const PER_EXTRA_BADGE_MS = 1000;
const MAX_MS = 7000;
const EXIT_MS = 250;
/** The move to its other place, when a dialogue opens or closes. */
const MOVE_MS = 200;

/** Where the popup shows without a dialogue. */
const TOP = "6%";
/** Space between the dialogue box and the popup, in px. */
const DIALOGUE_GAP = 16;

/** The badge art is 39 px, so twice that keeps its pixels whole. */
const ICON_SIZE = 78;

const leave = keyframes`
  from { opacity: 1; transform: translateY(0); }
  to { opacity: 0; transform: translateY(-10px); }
`;

/** How long a popup with `count` badges stays before it leaves, in ms. */
export function announcementDuration(count: number): number {
  return Math.min(
    BASE_MS + Math.max(0, count - 1) * PER_EXTRA_BADGE_MS,
    MAX_MS,
  );
}

/** The popup's label: one badge, or how many came together. */
export function announcementLabel(count: number): string {
  return count === 1
    ? "Conquista desbloqueada"
    : `${count} conquistas desbloqueadas`;
}

/**
 * The popup of the badges just unlocked, at the top of the game, or below the
 * dialogue box while one shows. One badge shows its icon, name and
 * description. Badges unlocked together share one popup, each with its icon
 * and name. A badge that comes while the popup is on screen joins it and
 * restarts its time.
 */
export function BadgeUnlockToast() {
  const announcement = useGameUIStore((s) => s.badgeAnnouncement);
  const dismiss = useGameUIStore((s) => s.dismissBadgeAnnouncement);
  const remove = useGameUIStore((s) => s.removeBadgeAnnouncement);
  const dialogueBottom = useDialogueStore((s) => s.dialogueBottom);
  const viewport = useCanvasViewport();

  const id = announcement?.id;
  const count = announcement?.badgeIds.length ?? 0;
  const exiting = announcement?.exiting ?? false;

  useEffect(() => {
    if (!id) return;
    const timer = exiting
      ? setTimeout(() => remove(id), EXIT_MS)
      : setTimeout(() => dismiss(id), announcementDuration(count));
    return () => clearTimeout(timer);
  }, [id, count, exiting, dismiss, remove]);

  if (!announcement) return null;
  const badges = announcement.badgeIds.flatMap((badgeId) => {
    const badge = BADGE_CATALOG.find((entry) => entry.id === badgeId);
    return badge ? [badge] : [];
  });
  if (badges.length === 0) return null;

  return (
    <CanvasViewportLayer viewport={viewport}>
      <Box
        role="status"
        aria-live="polite"
        sx={{
          position: "absolute",
          top: dialogueBottom === null ? TOP : dialogueBottom + DIALOGUE_GAP,
          transition: `top ${MOVE_MS}ms ease-out`,
          left: "50%",
          transform: "translateX(-50%)",
          width: "max-content",
          maxWidth: "min(92%, 640px)",
          zIndex: UI_LAYERS.NOTIFICATION,
        }}
      >
        <Box
          key={announcement.id}
          sx={{
            display: "flex",
            flexDirection: "column",
            gap: 1.5,
            p: 2,
            bgcolor: rc("surface"),
            color: rc("foreground"),
            border: `1px solid ${rc("border")}`,
            borderRadius: REPAIR_RADIUS.lg,
            boxShadow: `${REPAIR_SHADOWS.panel}, 0 0 32px -12px ${rc("primary")}`,
            fontFamily: REPAIR_FONTS.sans,
            animation: exiting
              ? `${leave} ${EXIT_MS}ms ease-in forwards`
              : REPAIR_ANIMATIONS.rise,
          }}
        >
          <Box
            component="p"
            sx={{
              ...labelXs,
              m: 0,
              fontFamily: REPAIR_FONTS.sans,
              fontWeight: 700,
              color: rc("primary"),
              textAlign: "center",
            }}
          >
            {announcementLabel(badges.length)}
          </Box>
          {badges.length === 1 ? (
            <SingleBadge badge={badges[0]} />
          ) : (
            <Box
              component="ul"
              sx={{
                m: 0,
                p: 0,
                listStyle: "none",
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "center",
                gap: 2,
              }}
            >
              {badges.map((badge) => (
                <Box
                  component="li"
                  key={badge.id}
                  sx={{
                    width: 104,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 0.75,
                    animation: REPAIR_ANIMATIONS.rise,
                  }}
                >
                  <BadgeIcon badge={badge} />
                  <Box
                    component="span"
                    sx={{
                      fontFamily: REPAIR_FONTS.display,
                      fontSize: "0.8125rem",
                      fontWeight: 700,
                      lineHeight: 1.25,
                      textAlign: "center",
                    }}
                  >
                    {badge.name}
                  </Box>
                </Box>
              ))}
            </Box>
          )}
        </Box>
      </Box>
    </CanvasViewportLayer>
  );
}

function SingleBadge({ badge }: { badge: BadgeConfig }) {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 2, pr: 1 }}>
      <BadgeIcon badge={badge} />
      <Box sx={{ minWidth: 0, maxWidth: 360 }}>
        <Box
          component="p"
          sx={{
            m: 0,
            fontFamily: REPAIR_FONTS.display,
            fontSize: "1.125rem",
            fontWeight: 700,
          }}
        >
          {badge.name}
        </Box>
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

function BadgeIcon({ badge }: { badge: BadgeConfig }) {
  return (
    <Box
      component="img"
      src={`/assets/${badgeIconPath(badge.icon_key)}`}
      alt=""
      sx={{
        flexShrink: 0,
        width: ICON_SIZE,
        height: ICON_SIZE,
        imageRendering: "pixelated",
      }}
    />
  );
}
