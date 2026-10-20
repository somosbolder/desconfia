import type { BadgeConfig } from "@/game/types/BadgeTypes";

/** Path under `assets/` of a badge's image, in public/assets/badges/. */
export function badgeIconPath(iconKey: string): string {
  return `badges/${iconKey}.png`;
}

/** Registry stat the game sets to 1 when the player completes the level. */
export function levelCompletedStat(levelId: string): string {
  return `level_completed:${levelId}`;
}

// The badge catalog lives in the front.
export const BADGE_CATALOG: BadgeConfig[] = [
  {
    id: "primeira_manutencao",
    name: "Primeira Manutenção",
    description: "Concluiu a Fase 1.",
    stat_required: levelCompletedStat("level_01"),
    condition: ">=",
    goal_value: 1,
    icon_key: "primeira-manutencao",
  },
];
