// ============================================================
//  AI TOKEN CONFIG
//  The AI tokens Marli collects on the archive floors, the label over the
//  elevator that asks for them, and the HUD counter. No Phaser import, so
//  the React HUD reads it too.
// ============================================================

import { LayoutConfig } from "./LayoutConfig";

/** A CSS hex color as the number Phaser shapes take. */
function hexColor(css: string): number {
  return Number.parseInt(css.slice(1, 7), 16);
}

/** Tiled class of a token point. The point is the coin's bottom center. */
export const AI_TOKEN_TILED_TYPE = "Token";

/** 8 frames of a spinning coin. Frame 0 shows its face. */
export const AI_TOKEN_SHEET = {
  key: "ai_token",
  path: "misc/token_spritesheet.png",
  frameWidth: 20,
  frameHeight: 21,
  frames: 8,
} as const;

export const AI_TOKEN_SPIN = {
  key: "ai_token_spin",
  frameRate: 10,
} as const;

export const AI_TOKEN = {
  /** Same texel size as the map tiles: 120x126 world px. */
  SCALE: LayoutConfig.GAME.MAP_SCALE,
  /** With the switches, batteries and terminals. */
  DEPTH: 10,
  /** Texels cut from each side of the coin before it counts as touched. */
  HITBOX_INSET_TEXELS: 3,
  /** The coin grows, rises and fades once taken, in ms. */
  COLLECT_MS: 250,
  COLLECT_GROWTH: 1.3,
  COLLECT_RISE: 60,
  POPUP: {
    GAIN: "+1 token de IA",
    /** Shown over the terminal that spends them. */
    spend: (amount: number) =>
      `-${amount} ${amount === 1 ? "token" : "tokens"} de IA`,
    FONT_FAMILY: '"Pixelify Sans", monospace',
    FONT_SIZE: 44,
    GAIN_COLOR: LayoutConfig.COLORS.INFO_TITLE,
    SPEND_COLOR: LayoutConfig.COLORS.INFO_BODY,
    STROKE_COLOR: LayoutConfig.COLORS.BLACK,
    STROKE_THICKNESS: 8,
    RISE: 90,
    MS: 1100,
    /** Over the world, like the context block label. */
    DEPTH: LayoutConfig.UI.DEPTHS.TUTORIAL,
  },
} as const;

/** The label over an elevator that asks for tokens. */
export const AI_TOKEN_GATE_LABEL = {
  /** 2/3 of the coin in the world: 80x84 world px. */
  ICON_SCALE: 4,
  /** Above the elevator doors (7) and the floor objects, under the hint key. */
  DEPTH: 12,
  /** Between the elevator's top and the label's bottom, in world px. */
  GAP: 24,
  PADDING_X: 24,
  PADDING_Y: 14,
  /** Between the icon, the text and the check. */
  SPACING: 16,
  BORDER: 4,
  BG_COLOR: LayoutConfig.COLORS.STANDARD_BG,
  BG_ALPHA: 0.92,
  FONT_FAMILY: '"Pixelify Sans", monospace',
  FONT_WEIGHT: "600",
  FONT_SIZE: 56,
  /** Tokens still missing. */
  SHORT_COLOR: LayoutConfig.COLORS.INFO_TITLE,
  SHORT_COLOR_HEX: hexColor(LayoutConfig.COLORS.INFO_TITLE),
  /** Enough tokens: the color changes and a check shows. */
  MET_COLOR: LayoutConfig.COLORS.SUCCESS_GREEN,
  MET_COLOR_HEX: hexColor(LayoutConfig.COLORS.SUCCESS_GREEN),
  CHECK_SIZE: 44,
  CHECK_THICKNESS: 9,
} as const;

/** The HUD counter shows frame 0 at twice its texels: 40x42 CSS px. */
export const AI_TOKEN_HUD_ICON_SCALE = 2;
