import { keyframes } from "@mui/material/styles";

// Visual identity of the repair terminals, ported from the prototype that
// refined them. Colors are OKLCH channels so any token can take an alpha.
const CHANNELS = {
  background: "0.19 0.028 240",
  foreground: "0.95 0.008 230",
  surface: "0.24 0.032 240",
  card: "0.26 0.034 242",
  primary: "0.79 0.13 188",
  primaryForeground: "0.18 0.03 230",
  muted: "0.29 0.03 240",
  mutedForeground: "0.7 0.022 240",
  accent: "0.82 0.15 78",
  accentForeground: "0.2 0.035 60",
  warning: "0.8 0.15 70",
  success: "0.76 0.15 155",
  destructive: "0.65 0.19 22",
  border: "0.36 0.036 240",
  empty: "0.83 0.07 20",
} as const;

export type RepairColor = keyof typeof CHANNELS;

/** A repair color, optionally with alpha (0 to 1). */
export function rc(name: RepairColor, alpha?: number): string {
  return alpha === undefined
    ? `oklch(${CHANNELS[name]})`
    : `oklch(${CHANNELS[name]} / ${alpha})`;
}

export const REPAIR_FONTS = {
  display: '"Space Grotesk", ui-sans-serif, system-ui, sans-serif',
  sans: '"DM Sans", ui-sans-serif, system-ui, sans-serif',
  mono: '"JetBrains Mono", ui-monospace, monospace',
} as const;

export const REPAIR_RADIUS = { sm: "4px", md: "6px", lg: "8px" } as const;

export const REPAIR_SHADOWS = {
  glow: `0 0 0 1px ${rc("primary")}, 0 0 28px -6px ${rc("primary")}`,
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
  fontSize: "0.68rem",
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
