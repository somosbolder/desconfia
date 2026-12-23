"use client";

import { Box } from "@mui/material";
import { useCallback, useEffect, useRef } from "react";

import type { ToastTone } from "@/shared/events/game-events";
import {
  REPAIR_FONTS,
  REPAIR_RADIUS,
  REPAIR_SHADOWS,
  type RepairColor,
  rc,
} from "@/ui/repairs/repairTokens";
import { useGameUIStore } from "@/ui/state/game-ui-store";
import { UI_LAYERS } from "@/ui/theme/tokens";

const EXIT_ANIMATION_MS = 250;

/** The edge and glow color of each tone. */
const TONE_COLOR: Record<ToastTone, RepairColor> = {
  info: "primary",
  alert: "destructive",
};

export function ToastItem({
  id,
  message,
  duration,
  tone,
  exiting,
  onDismiss,
  onDismissComplete,
}: {
  id: string;
  message: string;
  duration: number;
  tone: ToastTone;
  exiting: boolean;
  onDismiss: (id: string) => void;
  onDismissComplete: (id: string) => void;
}) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (exiting) return;

    timerRef.current = setTimeout(() => {
      onDismiss(id);
    }, duration);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [id, duration, exiting, onDismiss]);

  useEffect(() => {
    if (!exiting) return;

    exitTimerRef.current = setTimeout(() => {
      onDismissComplete(id);
    }, EXIT_ANIMATION_MS);

    return () => {
      if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
    };
  }, [id, exiting, onDismissComplete]);

  const color = TONE_COLOR[tone];
  return (
    <Box
      role={tone === "alert" ? "alert" : "status"}
      data-tone={tone}
      sx={{
        width: "max-content",
        maxWidth: "min(480px, 90vw)",
        px: 2.5,
        py: 1.75,
        bgcolor: rc("surface"),
        color: rc("foreground"),
        border: `1px solid ${tone === "alert" ? rc(color, 0.6) : rc("border")}`,
        borderLeft: `3px solid ${rc(color)}`,
        borderRadius: REPAIR_RADIUS.lg,
        boxShadow: `${REPAIR_SHADOWS.panel}, 0 0 32px -12px ${rc(color)}`,
        fontFamily: REPAIR_FONTS.sans,
        fontSize: "1rem",
        lineHeight: 1.45,
        textAlign: "center",
        wordBreak: "break-word",
        whiteSpace: "pre-line",
        animation: exiting
          ? `toast-exit ${EXIT_ANIMATION_MS}ms ease-in forwards`
          : "toast-enter 300ms ease-out",
        "@keyframes toast-enter": {
          from: { opacity: 0, transform: "translateY(-10px)" },
          to: { opacity: 1, transform: "translateY(0)" },
        },
        "@keyframes toast-exit": {
          from: { opacity: 1, transform: "translateY(0)" },
          to: { opacity: 0, transform: "translateY(-10px)" },
        },
      }}
    >
      {message}
    </Box>
  );
}

export function ToastNotification() {
  const toasts = useGameUIStore((s) => s.toasts);
  const dismissToast = useGameUIStore((s) => s.dismissToast);
  const removeToast = useGameUIStore((s) => s.removeToast);

  const handleDismiss = useCallback(
    (id: string) => dismissToast(id),
    [dismissToast],
  );
  const handleDismissComplete = useCallback(
    (id: string) => removeToast(id),
    [removeToast],
  );

  if (toasts.length === 0) return null;

  return (
    <Box
      sx={{
        position: "absolute",
        top: "15%",
        left: "50%",
        transform: "translateX(-50%)",
        display: "flex",
        flexDirection: "column",
        gap: 1,
        alignItems: "center",
        pointerEvents: "auto",
        zIndex: UI_LAYERS.NOTIFICATION,
      }}
    >
      {toasts.map((toast) => (
        <ToastItem
          key={toast.id}
          id={toast.id}
          message={toast.message}
          duration={toast.duration}
          tone={toast.tone}
          exiting={toast.exiting}
          onDismiss={handleDismiss}
          onDismissComplete={handleDismissComplete}
        />
      ))}
    </Box>
  );
}
