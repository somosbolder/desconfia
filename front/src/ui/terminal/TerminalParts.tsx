"use client";

import ArrowForward from "@mui/icons-material/ArrowForward";
import NewspaperOutlined from "@mui/icons-material/NewspaperOutlined";
import { Box, type SxProps, type Theme } from "@mui/material";
import type { ComponentType, ReactNode } from "react";

import {
  TERMINAL_ANIMATIONS,
  TERMINAL_BORDER,
  TERMINAL_BUTTON_FILL,
  TERMINAL_FONTS,
  TERMINAL_RADIUS,
  TERMINAL_SHADOWS,
  tc,
} from "./terminalTokens";

/** Pixel art of Sof-IA, 21×21, drawn at twice its size. */
const SOFIA_AVATAR_SRC = "/assets/npcs/maria/sof-ia_avatar.png";
const AVATAR_PX = 42;
const BADGE_PX = AVATAR_PX + 4;

export function SofiaAvatar() {
  return (
    <Box
      aria-hidden
      sx={{
        display: "grid",
        placeItems: "center",
        flexShrink: 0,
        width: BADGE_PX,
        height: BADGE_PX,
        border: `2px solid ${tc("electric", 0.6)}`,
        bgcolor: tc("card"),
        boxShadow: TERMINAL_SHADOWS.glow,
      }}
    >
      <Box
        component="img"
        src={SOFIA_AVATAR_SRC}
        alt=""
        sx={{
          width: AVATAR_PX,
          height: AVATAR_PX,
          imageRendering: "pixelated",
        }}
      />
    </Box>
  );
}

/** Initials in a square, for a person without art: Marli or Rodrigo. */
export function PersonBadge({
  initials,
  isPlayer,
}: {
  initials: string;
  isPlayer: boolean;
}) {
  return (
    <Box
      aria-hidden
      sx={{
        display: "grid",
        placeItems: "center",
        flexShrink: 0,
        width: BADGE_PX,
        height: BADGE_PX,
        border: `2px solid ${isPlayer ? tc("primary") : tc("warning")}`,
        bgcolor: isPlayer ? tc("primary", 0.25) : tc("warning", 0.15),
        color: isPlayer ? tc("foreground") : tc("warning"),
        fontFamily: TERMINAL_FONTS.pixel,
        fontSize: "10px",
      }}
    >
      {initials}
    </Box>
  );
}

export function TerminalButton({
  onClick,
  disabled = false,
  arrow = false,
  size = "lg",
  children,
}: {
  onClick: () => void;
  disabled?: boolean;
  /** Ends the label with an arrow, for a button that moves on. */
  arrow?: boolean;
  size?: "sm" | "lg";
  children: ReactNode;
}) {
  return (
    <Box
      component="button"
      type="button"
      onClick={onClick}
      disabled={disabled}
      sx={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 1,
        flexShrink: 0,
        height: size === "lg" ? 40 : 32,
        px: size === "lg" ? 4 : 2,
        border: "none",
        borderRadius: TERMINAL_RADIUS.sm,
        background: TERMINAL_BUTTON_FILL,
        color: tc("primaryForeground"),
        boxShadow: TERMINAL_SHADOWS.glow,
        fontFamily: TERMINAL_FONTS.sans,
        fontSize: size === "lg" ? "0.875rem" : "0.75rem",
        fontWeight: 500,
        whiteSpace: "nowrap",
        cursor: "pointer",
        "&:hover": { filter: "brightness(1.1)" },
        "&:focus-visible": {
          outline: `1px solid ${tc("electric")}`,
          outlineOffset: 2,
        },
        "&:disabled": { opacity: 0.4, cursor: "not-allowed", filter: "none" },
      }}
    >
      {children}
      {arrow && <ArrowForward sx={{ fontSize: 16 }} />}
    </Box>
  );
}

/** A line of Marli's, at the right, under her name and role. */
export function PlayerMessage({
  label,
  initials,
  children,
}: {
  label: string;
  initials: string;
  children: ReactNode;
}) {
  return (
    <Box
      sx={{
        display: "flex",
        justifyContent: "flex-end",
        gap: 1.5,
        animation: TERMINAL_ANIMATIONS.msgIn,
      }}
    >
      <Box sx={{ maxWidth: { xs: "85%", sm: "75%" } }}>
        <Box
          component="p"
          sx={{ m: 0, mb: 0.5, textAlign: "right", ...messageLabel }}
        >
          {label}
        </Box>
        <Box
          sx={{
            px: 2,
            py: 1.5,
            borderRadius: TERMINAL_RADIUS.lg,
            bgcolor: tc("primary"),
            color: tc("primaryForeground"),
            fontSize: "0.9375rem",
            lineHeight: 1.5,
          }}
        >
          {children}
        </Box>
      </Box>
      <PersonBadge initials={initials} isPlayer />
    </Box>
  );
}

/** A message of the AI, at the left, beside its avatar. */
export function AiMessage({
  label,
  wide = false,
  children,
}: {
  label: string;
  /** Takes the whole row, for a card inside the message. */
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <Box
      sx={{ display: "flex", gap: 1.5, animation: TERMINAL_ANIMATIONS.msgIn }}
    >
      <SofiaAvatar />
      <Box sx={{ minWidth: 0, ...(wide ? { flex: 1 } : { maxWidth: "85%" }) }}>
        <Box
          component="p"
          sx={{ m: 0, mb: 0.5, ...messageLabel, color: tc("electric") }}
        >
          {label}
        </Box>
        <Box
          sx={{
            fontSize: "0.9375rem",
            lineHeight: 1.625,
            "& > p": { m: 0 },
            "& > p + p": { mt: 1 },
          }}
        >
          {children}
        </Box>
      </Box>
    </Box>
  );
}

const messageLabel: SxProps<Theme> = {
  fontSize: "0.75rem",
  fontWeight: 600,
};

/** The AI's first answer, as a document. */
export function DraftCard({
  title,
  sentences,
  typed,
}: {
  title: string;
  sentences: readonly string[];
  /** What shows of each sentence. One the AI has not reached is missing. */
  typed: readonly string[];
}) {
  return (
    <Box
      sx={{
        borderRadius: TERMINAL_RADIUS.lg,
        border: `1px solid ${TERMINAL_BORDER}`,
        bgcolor: tc("card", 0.8),
        p: 2,
      }}
    >
      <Box
        component="p"
        sx={{
          m: 0,
          mb: 1,
          fontFamily: TERMINAL_FONTS.mono,
          fontSize: "0.6875rem",
          letterSpacing: "0.1em",
          textTransform: "uppercase",
          color: tc("electric"),
        }}
      >
        {title}
      </Box>
      <Box sx={{ display: "grid", gap: 1 }}>
        {sentences.slice(0, typed.length).map((sentence, i) => (
          <Box component="p" key={sentence} sx={{ m: 0 }}>
            {typed[i]}
          </Box>
        ))}
      </Box>
    </Box>
  );
}

/** A centered card of the terminal itself, not of a speaker. */
export function SystemCard({
  tone,
  icon: Icon,
  label,
  title,
  children,
}: {
  tone: "warning" | "electric";
  icon: ComponentType<{ sx?: SxProps<Theme> }>;
  label: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <Box
      component="section"
      aria-label={label}
      sx={{
        mx: "auto",
        width: "100%",
        maxWidth: 512,
        p: 2.5,
        borderRadius: TERMINAL_RADIUS.lg,
        border: `1px solid ${tc(tone, 0.4)}`,
        bgcolor: tc(tone, 0.05),
        color: tc(tone),
        textAlign: "center",
        animation: TERMINAL_ANIMATIONS.msgIn,
      }}
    >
      <Icon sx={{ display: "block", mx: "auto", mb: 1, fontSize: 24 }} />
      <Box
        component="p"
        sx={{
          m: 0,
          fontFamily: TERMINAL_FONTS.pixel,
          fontSize: "10px",
          letterSpacing: "0.1em",
          textTransform: "uppercase",
        }}
      >
        {label}
      </Box>
      <Box
        component="p"
        sx={{
          mt: 0.5,
          mb: 0,
          fontSize: "1.125rem",
          fontWeight: 600,
          color: tc("foreground"),
        }}
      >
        {title}
      </Box>
      {children}
    </Box>
  );
}

/** The news alert that opens the conversation, above the mission card. */
export function NewsCard({
  label,
  title,
  text,
}: {
  label: string;
  title: string;
  text: string;
}) {
  return (
    <Box
      component="section"
      aria-label={label}
      sx={{
        mx: "auto",
        width: "100%",
        maxWidth: 576,
        overflow: "hidden",
        borderRadius: TERMINAL_RADIUS.lg,
        border: `1px solid ${tc("destructive", 0.5)}`,
        bgcolor: tc("card", 0.8),
        animation: TERMINAL_ANIMATIONS.msgIn,
      }}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1,
          px: 2,
          py: 1,
          bgcolor: tc("destructive", 0.15),
          color: tc("destructive"),
          fontFamily: TERMINAL_FONTS.pixel,
          fontSize: "10px",
          letterSpacing: "0.1em",
          textTransform: "uppercase",
        }}
      >
        <NewspaperOutlined sx={{ fontSize: 16 }} />
        {label}
      </Box>
      <Box sx={{ p: 2 }}>
        <Box component="p" sx={{ m: 0, fontWeight: 600 }}>
          {title}
        </Box>
        <Box
          component="p"
          sx={{
            mt: 1,
            mb: 0,
            fontSize: "0.875rem",
            color: tc("mutedForeground"),
          }}
        >
          {text}
        </Box>
      </Box>
    </Box>
  );
}
