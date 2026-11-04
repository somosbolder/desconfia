"use client";

import CloseIcon from "@mui/icons-material/Close";
import { Box, IconButton } from "@mui/material";
import { type ReactNode, useEffect, useRef } from "react";

import { useCanvasViewport } from "@/ui/hooks/useCanvasViewport";
import { CanvasViewportLayer } from "@/ui/panels/CanvasViewportLayer";
import { UI_LAYERS } from "@/ui/theme/tokens";

import { type RepairKeyHandler, RepairKeysProvider } from "./RepairKeys";
import {
  REPAIR_ANIMATIONS,
  REPAIR_FONTS,
  REPAIR_RADIUS,
  REPAIR_SHADOWS,
  rc,
} from "./repairTokens";

const PANEL_HEIGHT = "min(94%, max(85%, 620px))";

// Keys that would scroll the page if their default ran.
const SCROLL_KEYS = new Set([
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  " ",
  "PageUp",
  "PageDown",
  "Home",
  "End",
]);

export interface RepairModalProps {
  label: string;
  closeLabel?: string;
  /** Without it the panel cannot be closed: no X button, and ESC does nothing. */
  onClose?: () => void;
  /** Shrink the panel to its content, up to the full panel height. */
  fitContent?: boolean;
  children: ReactNode;
}

/**
 * Terminal window over the game canvas. The game stays visible, dimmed,
 * around it. While open, every keydown stops here: the minigame handler
 * runs first, then ESC closes when the panel can close, and nothing
 * reaches Phaser or the overlay shortcuts.
 */
export function RepairModal({
  label,
  closeLabel,
  onClose,
  fitContent = false,
  children,
}: RepairModalProps) {
  const viewport = useCanvasViewport();
  const handlerRef = useRef<RepairKeyHandler | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    panelRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      e.stopPropagation();
      const consumed = handlerRef.current?.(e) ?? false;
      if (consumed) return;
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current?.();
        return;
      }
      if (SCROLL_KEYS.has(e.key)) e.preventDefault();
    };

    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, []);

  return (
    <CanvasViewportLayer viewport={viewport}>
      <Box
        sx={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          bgcolor: "rgba(0, 0, 0, 0.55)",
          pointerEvents: "auto",
          zIndex: UI_LAYERS.PANEL,
        }}
      >
        <Box
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label={label}
          tabIndex={-1}
          sx={{
            position: "relative",
            // 80% x 85% of the canvas, with a floor so the smallest supported
            // screen, 1366x768, still fits the content without much scrolling.
            width: "min(94%, max(80%, 1000px))",
            ...(fitContent
              ? { height: "auto", maxHeight: PANEL_HEIGHT }
              : { height: PANEL_HEIGHT }),
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            p: { xs: 2, md: 3 },
            // The content starts below the close button, so a scrolling
            // panel keeps its scrollbar clear of it.
            ...(onClose && { pt: 6 }),
            bgcolor: rc("surface"),
            color: rc("foreground"),
            border: `1px solid ${rc("border")}`,
            borderRadius: REPAIR_RADIUS.lg,
            boxShadow: REPAIR_SHADOWS.panel,
            fontFamily: REPAIR_FONTS.sans,
            outline: "none",
            animation: REPAIR_ANIMATIONS.rise,
          }}
        >
          {onClose && (
            <IconButton
              aria-label={closeLabel}
              onClick={onClose}
              sx={{
                position: "absolute",
                top: 8,
                right: 8,
                zIndex: 1,
                color: rc("mutedForeground"),
                "&:hover": { color: rc("foreground") },
              }}
            >
              <CloseIcon />
            </IconButton>
          )}
          <RepairKeysProvider handlerRef={handlerRef}>
            {children}
          </RepairKeysProvider>
        </Box>
      </Box>
    </CanvasViewportLayer>
  );
}
