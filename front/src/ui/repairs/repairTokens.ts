import { keyframes } from "@mui/material/styles";

import {
  TERMINAL_CHANNELS,
  TERMINAL_FONTS,
  TERMINAL_RADIUS,
} from "@/ui/terminal/terminalTokens";

// The repair minigames sit inside the Sof-IA terminal, so their colors come
// from its palette. Each name keeps its role in the minigames: `surface` for
// wells, `card` for the pieces in them, `primary` for focus and selection.
// Colors are OKLCH channels so any token can take an alpha.
const CHANNELS = {
  background: TERMINAL_CHANNELS.background,
  foreground: TERMINAL_CHANNELS.foreground,
  surface: TERMINAL_CHANNELS.background,
  card: TERMINAL_CHANNELS.card,
  primary: TERMINAL_CHANNELS.electric,
  primaryForeground: TERMINAL_CHANNELS.background,
  muted: TERMINAL_CHANNELS.muted,
  mutedForeground: TERMINAL_CHANNELS.mutedForeground,
  accent: TERMINAL_CHANNELS.accent,
  accentForeground: TERMINAL_CHANNELS.background,
  warning: TERMINAL_CHANNELS.warning,
  success: TERMINAL_CHANNELS.success,
  destructive: TERMINAL_CHANNELS.destructive,
  // Solid, as the terminal's electric lines look over its dark panels.
  border: "0.3 0.06 258",
  empty: TERMINAL_CHANNELS.destructive,
} as const;

export type RepairColor = keyof typeof CHANNELS;

/** A repair color, optionally with alpha (0 to 1). */
export function rc(name: RepairColor, alpha?: number): string {
  return alpha === undefined
    ? `oklch(${CHANNELS[name]})`
    : `oklch(${CHANNELS[name]} / ${alpha})`;
}

// The pieces of the block terminals. A piece keeps its color from the aid
// next to its text to its place in the puzzle area. Every color is
// saturated, so none reads as white, and none matches `success`, `warning`
// or `destructive`, which mark a right answer, a gap and an error.
// Neighbors in the list differ in hue, since the pieces of one block take
// consecutive colors.
const PIECE_CHANNELS = [
  "0.75 0.14 232",
  "0.74 0.16 45",
  "0.7 0.19 305",
  "0.86 0.16 118",
  "0.68 0.2 340",
  "0.8 0.12 200",
  "0.66 0.13 70",
  "0.62 0.2 266",
  "0.62 0.15 145",
] as const;

/** The color of the piece at `index`, optionally with alpha (0 to 1). */
export function pieceColor(index: number, alpha?: number): string {
  const channels = PIECE_CHANNELS[index % PIECE_CHANNELS.length];
  return alpha === undefined
    ? `oklch(${channels})`
    : `oklch(${channels} / ${alpha})`;
}

// A terminal may draw its labels, keys and counts in the sans font by
// setting this variable on its root. Without it they keep the pixel font.
const LABEL_FONT_VAR = "--repair-label-font";

export const REPAIR_FONTS = {
  display: TERMINAL_FONTS.sans,
  sans: TERMINAL_FONTS.sans,
  mono: `var(${LABEL_FONT_VAR}, ${TERMINAL_FONTS.mono})`,
} as const;

/** Set on a terminal's root, draws its `mono` text in the sans font. */
export const SANS_LABELS = {
  [LABEL_FONT_VAR]: TERMINAL_FONTS.sans,
} as const;

export const REPAIR_RADIUS = TERMINAL_RADIUS;

export const REPAIR_SHADOWS = {
  glow: `0 0 0 1px ${rc("primary")}, 0 0 24px -8px ${rc("primary")}`,
  panel: "0 24px 60px -30px oklch(0 0 0 / 0.85)",
} as const;

const shake = keyframes`
  0%, 100% { transform: translateX(0); }
  20% { transform: translateX(-6px); }
  40% { transform: translateX(6px); }
  60% { transform: translateX(-4px); }
  80% { transform: translateX(4px); }
`;

const rise = keyframes`
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
`;

const pulseSoft = keyframes`
  0%, 100% { opacity: 0.55; transform: scale(1); }
  50% { opacity: 1; transform: scale(1.06); }
`;

const pulse = keyframes`
  50% { opacity: 0.5; }
`;

// Short tremor each cycle: the text looks unstable without hurting reading.
const glitch = keyframes`
  0%, 86%, 100% { transform: translate(0); text-shadow: none; }
  88% {
    transform: translate(-1px, 0);
    text-shadow: 1px 0 ${rc("destructive")}, -1px 0 ${rc("primary")};
  }
  92% {
    transform: translate(1px, 0);
    text-shadow: -1px 0 ${rc("destructive")}, 1px 0 ${rc("primary")};
  }
`;

// An unstable signal: the AI avatar before its terminals are repaired.
const flicker = keyframes`
  0%, 100% { opacity: 1; }
  35% { opacity: 0.55; }
  60% { opacity: 0.85; }
  72% { opacity: 0.4; }
`;

const stamp = keyframes`
  from { opacity: 0; transform: scale(1.8) rotate(-8deg); }
  to { opacity: 1; transform: scale(1) rotate(-8deg); }
`;

// A rule line leaves or enters sideways. `--dir` is 1 or -1: the side the
// player's cursor moved to.
const ruleOut = keyframes`
  from { opacity: 1; transform: translateX(0); }
  to { opacity: 0; transform: translateX(calc(var(--dir) * 32px)); }
`;

const ruleIn = keyframes`
  from { opacity: 0; transform: translateX(calc(var(--dir) * -32px)); }
  to { opacity: 1; transform: translateX(0); }
`;

export const REPAIR_ANIMATIONS = {
  shake: `${shake} 0.4s ease`,
  rise: `${rise} 0.45s cubic-bezier(0.22, 1, 0.36, 1) both`,
  pulseSoft: `${pulseSoft} 2.6s ease-in-out infinite`,
  pulse: `${pulse} 2s cubic-bezier(0.4, 0, 0.6, 1) infinite`,
  glitch: `${glitch} 3.2s steps(1, end) infinite`,
  flicker: `${flicker} 2.4s steps(3, end) infinite`,
  stamp: `${stamp} 0.35s cubic-bezier(0.22, 1, 0.36, 1) both`,
  ruleOut: `${ruleOut} 0.22s ease-in both`,
  ruleIn: `${ruleIn} 0.28s cubic-bezier(0.22, 1, 0.36, 1) 0.06s both`,
} as const;

/** Small uppercase mono label used for terminal names and section titles. */
export const labelXs = {
  fontFamily: REPAIR_FONTS.mono,
  fontSize: "0.75rem",
  letterSpacing: "0.14em",
  textTransform: "uppercase",
  color: rc("mutedForeground"),
} as const;

/** Keyboard cursor outline shared by every minigame. */
export function cursorOutline(offset = 2, color: RepairColor = "primary") {
  return {
    outline: `2px solid ${rc(color)}`,
    outlineOffset: `${offset}px`,
  } as const;
}
