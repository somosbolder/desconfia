"use client";

import AddCommentOutlined from "@mui/icons-material/AddCommentOutlined";
import CloseIcon from "@mui/icons-material/Close";
import FolderOpenOutlined from "@mui/icons-material/FolderOpenOutlined";
import HelpOutlineOutlined from "@mui/icons-material/HelpOutlineOutlined";
import HistoryOutlined from "@mui/icons-material/HistoryOutlined";
import LockOutlined from "@mui/icons-material/LockOutlined";
import RouteOutlined from "@mui/icons-material/RouteOutlined";
import { Box, IconButton } from "@mui/material";
import {
  type ComponentType,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";

import type { TerminalFrame } from "@/shared/terminal/content";
import { useCanvasViewport } from "@/ui/hooks/useCanvasViewport";
import { CanvasViewportLayer } from "@/ui/panels/CanvasViewportLayer";
import {
  type RepairKeyHandler,
  RepairKeysProvider,
  useCapturedKeys,
} from "@/ui/repairs/RepairKeys";
import { useGameUIStore } from "@/ui/state/game-ui-store";
import { UI_LAYERS } from "@/ui/theme/tokens";

import {
  TerminalPanel,
  type TerminalPanelContent,
  type TerminalPanelKind,
} from "./TerminalPanels";
import { SofiaAvatar, TerminalButton } from "./TerminalParts";
import {
  TERMINAL_ANIMATIONS,
  TERMINAL_BACKGROUND,
  TERMINAL_BORDER,
  TERMINAL_FONTS,
  TERMINAL_INPUT_BORDER,
  TERMINAL_RADIUS,
  TERMINAL_SCANLINES,
  TERMINAL_SIDEBAR_BORDER,
  tc,
} from "./terminalTokens";

/** The locked chat input at the bottom: a hint, or the player's reply. */
export interface TerminalBar {
  text: string;
  /** Shows the text as the player's own words, not as a hint. */
  emphasis?: boolean;
  /** The button that sends the reply, when the step has one. */
  reply?: { label: string; onClick: () => void; disabled?: boolean } | null;
}

/**
 * A Sof-IA terminal over the whole canvas: the sidebar, the header with
 * one light per repaired terminal, the main area and the bottom bar. The
 * sidebar opens the panels over the terminal. While the terminal is up,
 * every key stops here. ESC closes the open panel first, then the terminal,
 * through `onClose`. Other keys go to the handler `children` register with
 * `useRepairKeys`, while no panel is open.
 */
export function TerminalShell({
  frame,
  label,
  subtitle,
  panels,
  bar,
  onRestart,
  onClose,
  children,
}: {
  frame: TerminalFrame;
  /** Name of the dialog, for screen readers. */
  label: string;
  /** Name of the terminal in the header, after the AI's name. */
  subtitle: string;
  panels: Omit<TerminalPanelContent, "frame">;
  bar: TerminalBar;
  onRestart: () => void;
  onClose: () => void;
  /** The main area, between the header and the bottom bar. */
  children: ReactNode;
}) {
  const viewport = useCanvasViewport();
  const keysRef = useRef<RepairKeyHandler | null>(null);
  const contentKeysRef = useRef<RepairKeyHandler | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const [panel, setPanel] = useState<TerminalPanelKind | null>(null);
  useCapturedKeys(keysRef, onClose);

  // An open panel takes ESC and keeps every other key from the content.
  keysRef.current = (e) => {
    if (!panel) return contentKeysRef.current?.(e) ?? false;
    if (e.key !== "Escape") return false;
    e.preventDefault();
    setPanel(null);
    return true;
  };

  useEffect(() => {
    rootRef.current?.focus();
  }, []);

  const restart = () => {
    setPanel(null);
    onRestart();
  };

  return (
    <CanvasViewportLayer viewport={viewport}>
      <Box
        ref={rootRef}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        sx={{
          position: "absolute",
          inset: 0,
          zIndex: UI_LAYERS.FULLSCREEN,
          display: "flex",
          overflow: "hidden",
          pointerEvents: "auto",
          background: TERMINAL_BACKGROUND,
          color: tc("foreground"),
          fontFamily: TERMINAL_FONTS.sans,
          outline: "none",
          "&::after": {
            content: '""',
            position: "absolute",
            inset: 0,
            zIndex: 3,
            pointerEvents: "none",
            background: TERMINAL_SCANLINES,
          },
        }}
      >
        <Sidebar frame={frame} onRestart={restart} onOpen={setPanel} />

        <Box
          sx={{
            display: "flex",
            flex: 1,
            minWidth: 0,
            flexDirection: "column",
          }}
        >
          <Header frame={frame} subtitle={subtitle} onClose={onClose} />
          <RepairKeysProvider handlerRef={contentKeysRef}>
            {children}
          </RepairKeysProvider>
          <BottomBar frame={frame} bar={bar} />
        </Box>

        {panel && (
          <TerminalPanel
            kind={panel}
            content={{ frame, ...panels }}
            onClose={() => setPanel(null)}
          />
        )}
      </Box>
    </CanvasViewportLayer>
  );
}

function Sidebar({
  frame,
  onRestart,
  onOpen,
}: {
  frame: TerminalFrame;
  onRestart: () => void;
  onOpen: (panel: TerminalPanelKind) => void;
}) {
  const { nav } = frame;
  const items: {
    label: string;
    icon: ComponentType<{ sx?: object }>;
    onClick: () => void;
  }[] = [
    { label: nav.restart, icon: AddCommentOutlined, onClick: onRestart },
    {
      label: nav.history,
      icon: HistoryOutlined,
      onClick: () => onOpen("history"),
    },
    {
      label: nav.sources,
      icon: FolderOpenOutlined,
      onClick: () => onOpen("sources"),
    },
    {
      label: nav.progress,
      icon: RouteOutlined,
      onClick: () => onOpen("progress"),
    },
    {
      label: nav.help,
      icon: HelpOutlineOutlined,
      onClick: () => onOpen("help"),
    },
  ];

  return (
    <Box
      component="aside"
      sx={{
        display: "flex",
        flexDirection: "column",
        flexShrink: 0,
        gap: 1,
        width: { xs: 72, lg: 240 },
        alignItems: { xs: "center", lg: "stretch" },
        py: 2,
        px: { xs: 0, lg: 1.5 },
        borderRight: `1px solid ${TERMINAL_SIDEBAR_BORDER}`,
        bgcolor: tc("sidebar"),
      }}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1,
          mb: 2,
          px: { lg: 1 },
        }}
      >
        <SofiaAvatar />
        <Box
          component="span"
          sx={{
            display: { xs: "none", lg: "block" },
            fontFamily: TERMINAL_FONTS.pixel,
            fontSize: "10px",
          }}
        >
          {frame.brand}
        </Box>
      </Box>

      <Box
        component="nav"
        sx={{ display: "flex", flexDirection: "column", gap: 1 }}
      >
        {items.map(({ label, icon: Icon, onClick }) => (
          <Box
            component="button"
            type="button"
            key={label}
            aria-label={label}
            title={label}
            onClick={onClick}
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: { xs: "center", lg: "flex-start" },
              gap: 1.5,
              minHeight: 44,
              px: 1.5,
              py: 1,
              border: "none",
              borderRadius: TERMINAL_RADIUS.md,
              bgcolor: "transparent",
              color: tc("mutedForeground"),
              font: "inherit",
              fontSize: "0.875rem",
              textAlign: "left",
              cursor: "pointer",
              transition: "background-color 0.15s, color 0.15s",
              "&:hover": { bgcolor: tc("muted"), color: tc("foreground") },
              "&:focus-visible": {
                outline: `1px solid ${tc("electric")}`,
                outlineOffset: -1,
              },
            }}
          >
            <Icon sx={{ fontSize: 20, flexShrink: 0 }} />
            <Box
              component="span"
              sx={{ display: { xs: "none", lg: "inline" } }}
            >
              {label}
            </Box>
          </Box>
        ))}
      </Box>

      <Box
        component="p"
        sx={{
          mt: "auto",
          mb: 0,
          px: 1.5,
          display: { xs: "none", lg: "block" },
          fontSize: "0.6875rem",
          lineHeight: 1.4,
          color: tc("mutedForeground"),
        }}
      >
        {frame.disclaimer}
      </Box>
    </Box>
  );
}

function Header({
  frame,
  subtitle,
  onClose,
}: {
  frame: TerminalFrame;
  subtitle: string;
  onClose: () => void;
}) {
  const { modules } = frame;
  // A floor's mission completes when its terminal is repaired.
  const restored = useGameUIStore(
    (s) =>
      s.missions.filter(
        (m) => m.steps.length > 0 && m.steps.every((step) => step.done),
      ).length,
  );

  return (
    <Box
      component="header"
      sx={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        columnGap: 2,
        rowGap: 1,
        px: 2,
        py: 1.5,
        borderBottom: `1px solid ${TERMINAL_BORDER}`,
        bgcolor: tc("background", 0.6),
        backdropFilter: "blur(8px)",
      }}
    >
      <Box
        component="h1"
        sx={{
          m: 0,
          fontFamily: TERMINAL_FONTS.pixel,
          fontSize: "11px",
          fontWeight: 400,
          lineHeight: 1.5,
        }}
      >
        {frame.title}{" "}
        <Box component="span" sx={{ color: tc("electric") }}>
          {"//"}
        </Box>{" "}
        {subtitle}
        <Box
          component="span"
          aria-hidden
          sx={{ color: tc("accent"), animation: TERMINAL_ANIMATIONS.blink }}
        >
          _
        </Box>
      </Box>

      <Box
        component="span"
        sx={{
          display: "inline-flex",
          alignItems: "center",
          gap: 1,
          px: 1.25,
          py: 0.25,
          borderRadius: "9999px",
          border: `1px solid ${tc("warning", 0.4)}`,
          fontSize: "0.75rem",
          color: tc("warning"),
        }}
      >
        <Box
          component="span"
          aria-hidden
          sx={{
            width: 8,
            height: 8,
            borderRadius: "50%",
            bgcolor: tc("warning"),
            animation: TERMINAL_ANIMATIONS.pulse,
          }}
        />
        {frame.status}
      </Box>

      <Box
        component="span"
        sx={{
          display: { xs: "none", md: "inline" },
          fontSize: "0.75rem",
          color: tc("mutedForeground"),
        }}
      >
        {frame.missionPrefix}{" "}
        <Box component="strong" sx={{ color: tc("foreground") }}>
          {frame.missionName}
        </Box>{" "}
        · {frame.company}
      </Box>

      <Box sx={{ ml: "auto", display: "flex", alignItems: "center", gap: 1.5 }}>
        <Box
          aria-hidden
          data-testid="module-lights"
          data-restored={restored}
          sx={{ display: "flex", gap: 0.5 }}
        >
          {modules.map((name, i) => (
            <Box
              key={name}
              title={name}
              sx={{
                width: 20,
                height: 12,
                border: `1px solid ${TERMINAL_BORDER}`,
                bgcolor: i < restored ? tc("success") : tc("muted"),
                transition: "background-color 0.3s",
              }}
            />
          ))}
        </Box>
        <Box
          component="span"
          sx={{
            fontFamily: TERMINAL_FONTS.mono,
            fontSize: "0.75rem",
            color: tc("success"),
          }}
        >
          {Math.min(restored, modules.length)}/{modules.length}
        </Box>
        <IconButton
          aria-label={frame.close}
          onClick={onClose}
          size="small"
          sx={{
            borderRadius: TERMINAL_RADIUS.md,
            color: tc("mutedForeground"),
            "&:hover": { color: tc("foreground"), bgcolor: tc("secondary") },
          }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </Box>
    </Box>
  );
}

function BottomBar({ frame, bar }: { frame: TerminalFrame; bar: TerminalBar }) {
  return (
    <Box
      sx={{
        px: 2,
        py: 1.5,
        borderTop: `1px solid ${TERMINAL_BORDER}`,
        bgcolor: tc("background", 0.6),
        backdropFilter: "blur(8px)",
      }}
    >
      <Box
        sx={{
          mx: "auto",
          maxWidth: 768,
          display: "flex",
          alignItems: "center",
          gap: 1.5,
          px: 2,
          py: 1.5,
          borderRadius: TERMINAL_RADIUS.lg,
          border: `1px solid ${TERMINAL_INPUT_BORDER}`,
          bgcolor: tc("card", 0.7),
        }}
      >
        <Box
          component="span"
          aria-hidden
          sx={{
            fontFamily: TERMINAL_FONTS.pixel,
            fontSize: "0.75rem",
            color: tc("accent"),
          }}
        >
          &gt;
        </Box>
        <LockOutlined
          sx={{ fontSize: 16, flexShrink: 0, color: tc("mutedForeground") }}
        />
        <Box
          component="p"
          aria-live="polite"
          sx={{
            flex: 1,
            m: 0,
            fontSize: "0.875rem",
            color: bar.emphasis ? tc("foreground") : tc("mutedForeground"),
          }}
        >
          {bar.text}
        </Box>
        {bar.reply && (
          <TerminalButton
            size="sm"
            onClick={bar.reply.onClick}
            disabled={bar.reply.disabled}
          >
            {bar.reply.label}
          </TerminalButton>
        )}
      </Box>
      <Box
        component="p"
        sx={{
          mx: "auto",
          mt: 1,
          mb: 0,
          maxWidth: 768,
          textAlign: "center",
          fontSize: "0.6875rem",
          color: tc("mutedForeground"),
        }}
      >
        {frame.footer}
      </Box>
    </Box>
  );
}
