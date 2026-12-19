import type { BadgeConfig } from "@/game/types/BadgeTypes";

/**
 * Debug switch: true makes the office board and the badge panel show every
 * badge as unlocked, to lay out the board in Tiled. Keep it false.
 */
export const TEMP_SHOW_ALL_BADGES = false;

/** Path under `assets/` of a badge's image, in public/assets/badges/. */
export function badgeIconPath(iconKey: string): string {
  return `badges/${iconKey}.png`;
}

/** Registry stat the game sets to 1 when the player completes the level. */
export function levelCompletedStat(levelId: string): string {
  return `level_completed:${levelId}`;
}

/** Set to 1 when the player completes the level with every point. */
export function levelPerfectStat(levelId: string): string {
  return `level_perfect:${levelId}`;
}

/**
 * Set to 1 when the player completes the level and no laser and no boss hit
 * her during that run.
 */
export function levelUnhurtStat(levelId: string): string {
  return `level_unhurt:${levelId}`;
}

/** Set to 1 when the player beats the level's boss and it never hit her. */
export function bossUnhurtStat(levelId: string): string {
  return `boss_unhurt:${levelId}`;
}

/** The levels whose AI tokens the all-tokens badge asks for. */
export const AI_TOKEN_BADGE_LEVELS = ["level_01", "level_02"] as const;

/**
 * Registry stat with how many of `AI_TOKEN_BADGE_LEVELS` the player
 * completed after picking up every token of the level's map.
 */
export const AI_TOKEN_LEVELS_STAT = "ai_tokens_all_collected_levels";

/** How many of `AI_TOKEN_BADGE_LEVELS` are in `levelIds`. */
export function aiTokenBadgeProgress(levelIds: readonly string[]): number {
  return AI_TOKEN_BADGE_LEVELS.filter((id) => levelIds.includes(id)).length;
}

// The badge catalog lives in the front. Names, descriptions and icons of the
// badges after Primeira Manutenção are provisional, see #432.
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
  {
    id: "relatorio_impecavel",
    name: "Relatório Impecável",
    description: "Concluiu a Fase 1 com a pontuação máxima.",
    stat_required: levelPerfectStat("level_01"),
    condition: ">=",
    goal_value: 1,
    icon_key: "relatorio-impecavel",
  },
  {
    id: "passo_leve",
    name: "Passo Leve",
    description: "Concluiu a Fase 1 sem tocar em nenhum laser.",
    stat_required: levelUnhurtStat("level_01"),
    condition: ">=",
    goal_value: 1,
    icon_key: "passo-leve",
  },
  {
    id: "luminora_acesa",
    name: "Luminora Acesa",
    description: "Concluiu a Fase 2 e reativou a energia de Luminora.",
    stat_required: levelCompletedStat("level_02"),
    condition: ">=",
    goal_value: 1,
    icon_key: "luminora-acesa",
  },
  {
    id: "protocolo_perfeito",
    name: "Protocolo Perfeito",
    description: "Concluiu a Fase 2 com a pontuação máxima.",
    stat_required: levelPerfectStat("level_02"),
    condition: ">=",
    goal_value: 1,
    icon_key: "protocolo-perfeito",
  },
  {
    id: "sem_arranhoes",
    name: "Sem Arranhões",
    description:
      "Concluiu a Fase 2 sem tocar em nenhum laser e sem levar golpe do chefe.",
    stat_required: levelUnhurtStat("level_02"),
    condition: ">=",
    goal_value: 1,
    icon_key: "sem-arranhoes",
  },
  {
    id: "intocavel",
    name: "Intocável",
    description: "Derrotou o chefe sem levar nenhum golpe dele.",
    stat_required: bossUnhurtStat("level_02"),
    condition: ">=",
    goal_value: 1,
    icon_key: "intocavel",
  },
  {
    id: "colecionador_de_tokens",
    name: "Colecionador de Tokens",
    description: "Coletou todos os tokens de IA das Fases 1 e 2.",
    stat_required: AI_TOKEN_LEVELS_STAT,
    condition: ">=",
    goal_value: AI_TOKEN_BADGE_LEVELS.length,
    icon_key: "colecionador-de-tokens",
  },
];
