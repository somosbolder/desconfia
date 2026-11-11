import { keyframes } from "@mui/material/styles";

// Visual identity of the Sof-IA terminal, ported from the prototype in
// lov_desconf. Colors are OKLCH channels so any token can take an alpha.
// The repair terminals draw their minigames from the same channels.
export const TERMINAL_CHANNELS = {
  background: "0.16 0.035 265",
  foreground: "0.984 0.003 248",
  card: "0.22 0.045 265",
  popover: "0.24 0.05 265",
  primary: "0.546 0.215 263",
  primaryLight: "0.62 0.2 255",
  primaryForeground: "0.984 0.003 248",
  secondary: "0.27 0.05 265",
  muted: "0.25 0.04 265",
  mutedForeground: "0.71 0.035 257",
  accent: "0.8 0.13 212",
  warning: "0.84 0.16 84",
  destructive: "0.72 0.17 13",
  success: "0.77 0.15 163",
  electric: "0.75 0.14 232",
  sidebar: "0.13 0.03 265",
  shadow: "0 0 0",
} as const;

export type TerminalColor = keyof typeof TERMINAL_CHANNELS;

/** A terminal color, optionally with alpha (0 to 1). */
export function tc(name: TerminalColor, alpha?: number): string {
  return alpha === undefined
    ? `oklch(${TERMINAL_CHANNELS[name]})`
    : `oklch(${TERMINAL_CHANNELS[name]} / ${alpha})`;
}

/** Thin lines: electric blue at low alpha. */
export const TERMINAL_BORDER = tc("electric", 0.16);
export const TERMINAL_SIDEBAR_BORDER = tc("electric", 0.12);
export const TERMINAL_INPUT_BORDER = tc("electric", 0.22);

export const TERMINAL_FONTS = {
  sans: '"Sora", ui-sans-serif, system-ui, sans-serif',
  mono: '"Pixelify Sans", "JetBrains Mono", monospace',
  pixel: '"Press Start 2P", monospace',
} as const;

/** Near-square corners, as pixel art. */
export const TERMINAL_RADIUS = { sm: "2px", md: "3px", lg: "4px" } as const;

export const TERMINAL_SHADOWS = {
  glow: `4px 4px 0 0 ${tc("primary", 0.55)}, 0 0 24px -8px ${tc("accent", 0.35)}`,
} as const;

/** Faint pixel grid over two soft glows, on the terminal background. */
export const TERMINAL_BACKGROUND = [
  `linear-gradient(${tc("electric", 0.05)} 1px, transparent 1px) 0 0 / 16px 16px`,
  `linear-gradient(90deg, ${tc("electric", 0.05)} 1px, transparent 1px) 0 0 / 16px 16px`,
  `radial-gradient(1200px 600px at 70% -10%, ${tc("primary", 0.22)}, transparent 60%)`,
  `radial-gradient(800px 500px at 0% 100%, ${tc("accent", 0.1)}, transparent 60%)`,
  tc("background"),
].join(", ");

/** Two-tone fill of the main buttons. */
export const TERMINAL_BUTTON_FILL = `linear-gradient(180deg, ${tc("primaryLight")} 0 50%, ${tc("primary")} 50% 100%)`;

/** CRT lines drawn over the whole terminal. */
export const TERMINAL_SCANLINES = `repeating-linear-gradient(0deg, ${tc("shadow", 0.12)} 0 1px, transparent 1px 3px)`;

const msgIn = keyframes`
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: none; }
`;

const blink = keyframes`
  50% { opacity: 0; }
`;

const pulse = keyframes`
  50% { opacity: 0.5; }
`;

export const TERMINAL_ANIMATIONS = {
  msgIn: `${msgIn} 0.35s ease-out both`,
  blink: `${blink} 1s steps(1) infinite`,
  pulse: `${pulse} 2s cubic-bezier(0.4, 0, 0.6, 1) infinite`,
} as const;
