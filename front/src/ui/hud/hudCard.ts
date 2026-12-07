import { LayoutConfig } from "@/game/constants/LayoutConfig";
import { REPAIR_FONTS } from "@/ui/repairs/repairTokens";
import { GAME_UI_TOKENS } from "@/ui/theme/tokens";

/** The look of a HUD card: the stars, the tokens, the floor, the objective. */
export const HUD_CARD_SX = {
  px: 2,
  py: 1,
  bgcolor: LayoutConfig.COLORS.MAP_BG_CSS,
  borderRadius: `${GAME_UI_TOKENS.radius.small}px`,
  boxShadow: "0px 4px 8px rgba(0, 0, 0, 0.25)",
  fontFamily: REPAIR_FONTS.sans,
  color: GAME_UI_TOKENS.colors.textPrimary,
} as const;

/** The small caps label a HUD card opens with. */
export const HUD_LABEL_SX = {
  fontSize: "0.75rem",
  letterSpacing: "0.14em",
} as const;
