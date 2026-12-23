import { LayoutConfig } from "@/game/constants/LayoutConfig";

export const GAME_UI_TOKENS = {
  colors: {
    bgPrimary: "#161717",
    bgSecondary: "#1c1d1d",
    bgTertiary: "#1e1f1f",
    textPrimary: "#f4eede",
    textSecondary: "#a0a0a0",
    accentGold: "#d9ad56",
    accentGoldHover: "#e5c158",
    white: "#ffffff",
  },
  fonts: {
    display: LayoutConfig.FONTS.TITLE,
    body: LayoutConfig.FONTS.BODY,
  },
  radius: {
    panel: 16,
    small: 8,
  },
} as const;

export const UI_LAYERS = {
  HUD: 100,
  SIDE_PANEL: 200,
  IN_WORLD: 300,
  PANEL: 400,
  FULLSCREEN: 500,
  NOTIFICATION: 600,
} as const;
