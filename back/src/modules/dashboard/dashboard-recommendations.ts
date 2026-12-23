import type { ChallengeStep } from "./dashboard.constants";
import type {
  DashboardChallengeDto,
  DashboardRecommendationDto,
  RecommendationIndicatorDto,
  RecommendationLevel,
  RecommendationRuleId,
} from "./dto/dashboard-metrics.dto";

/**
 * Thresholds of the recommendation rules (#278). Every rate is a fraction
 * from 0 to 1. The rules, their order and the texts are in
 * docs/tecnico/recomendacoes-de-capacitacao.md. Change both together.
 */
export const RECOMMENDATION_THRESHOLDS = {
  /** Below this completion rate, the competence is a priority. */
  completionPriority: 0.7,
  /** Below this first-try rate, the competence needs reinforcement. */
  firstTryReinforce: 0.5,
  /** At or above this retry rate, the competence needs reinforcement. */
  retryReinforce: 0.4,
  /** At or above this first-try rate, with a low retry rate, it is consolidated. */
  firstTryConsolidated: 0.8,
  /** Below this retry rate, with a high first-try rate, it is consolidated. */
  retryConsolidated: 0.2,
} as const;

/** The T&D focus of each competence, and the practical action for it. */
export const COMPETENCE_ACTIONS: Record<
  ChallengeStep,
  { focus: string; action: string }
> = {
  prompt: {
    focus: "prompt estruturado e ambiguidade",
    action:
      "Oficina de escrita de instruções com objetivo, contexto, formato de saída e restrições. Inclua a reescrita de pedidos ambíguos.",
  },
  grounding: {
    focus: "evidências e seleção de contexto",
    action:
      "Exercício de escolher as fontes e os trechos certos para a tarefa antes de pedir a resposta à IA.",
  },
  verification: {
    focus: "validação de respostas",
    action:
      "Checklist de validação de respostas de IA, com conferência de números, nomes e fontes contra o material original.",
  },
  supervision: {
    focus: "supervisão humana",
    action:
      "Estudo de casos sobre quando a decisão precisa de revisão humana antes de seguir.",
  },
  context: {
    focus: "seleção de contexto",
    action:
      "Exercício de montar o contexto de um pedido só com os documentos que respondem à tarefa, sem cópias, dados antigos ou material de outro assunto.",
  },
  ambiguity: {
    focus: "clareza da instrução",
    action:
      "Oficina de reescrita de instruções vagas, trocando cada expressão com mais de uma leitura por critério, prazo e responsável verificáveis.",
  },
  protocol: {
    focus: "economia de tokens",
    action:
      "Exercício de planejar uma tarefa em etapas dentro de um orçamento de tokens, com o modelo e o nível de detalhe que cada etapa pede.",
  },
};

const INSUFFICIENT_TEXT =
  "Dados insuficientes para recomendar. O desafio precisa de pelo menos 10 pessoas que o iniciaram e de pelo menos uma tentativa.";

function percent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

function indicator(
  key: RecommendationIndicatorDto["key"],
  value: number,
  comparison: RecommendationIndicatorDto["comparison"],
  threshold: number,
): RecommendationIndicatorDto {
  return { key, value, comparison, threshold };
}

const INDICATOR_LABELS: Record<RecommendationIndicatorDto["key"], string> = {
  completionRate: "Taxa de conclusão",
  firstTryRate: "Acerto na primeira tentativa",
  retryRate: "Pessoas com retry",
};

const COMPARISON_TEXT: Record<
  RecommendationIndicatorDto["comparison"],
  string
> = {
  lt: "abaixo do limiar de",
  gte: "no limiar ou acima de",
};

/** "Taxa de conclusão de 62%, abaixo do limiar de 70%." */
function explain(indicators: RecommendationIndicatorDto[]): string {
  return indicators
    .map(
      ({ key, value, comparison, threshold }) =>
        `${INDICATOR_LABELS[key]} de ${percent(value)}, ${COMPARISON_TEXT[comparison]} ${percent(threshold)}.`,
    )
    .join(" ");
}

function actionText(level: RecommendationLevel, step: ChallengeStep): string {
  const { focus, action } = COMPETENCE_ACTIONS[step];
  switch (level) {
    case "priority":
      return `Priorize uma ação de capacitação em ${focus}. ${action}`;
    case "reinforce":
      return `Reforce ${focus} com prática guiada. ${action}`;
    case "consolidated":
      return `O grupo já domina ${focus}. Mantenha uma revisão curta nas próximas turmas.`;
    case "monitor":
      return `Sem ação específica agora. Acompanhe ${focus} no próximo período.`;
    case "insufficient":
      return INSUFFICIENT_TEXT;
  }
}

function recommendation(
  challenge: DashboardChallengeDto,
  level: RecommendationLevel,
  rule: RecommendationRuleId,
  indicators: RecommendationIndicatorDto[],
  reason: string,
): DashboardRecommendationDto {
  return {
    challengeId: challenge.id,
    step: challenge.step,
    phase: challenge.phase,
    level,
    rule,
    indicators,
    reason,
    action: actionText(level, challenge.step),
  };
}

/**
 * One deterministic recommendation for one challenge. The first rule that
 * matches wins, in the order of the doc. Reads only the aggregate rates of
 * the challenge, never a player.
 */
export function recommendFor(
  challenge: DashboardChallengeDto,
): DashboardRecommendationDto {
  const t = RECOMMENDATION_THRESHOLDS;
  const { completionRate, firstTryRate, retryRate } = challenge;

  // R0: a small sample never gets a classification.
  if (
    challenge.insufficient ||
    completionRate === null ||
    firstTryRate === null ||
    retryRate === null
  ) {
    return recommendation(
      challenge,
      "insufficient",
      "R0",
      [],
      INSUFFICIENT_TEXT,
    );
  }

  // R1: many people did not complete the challenge.
  if (completionRate < t.completionPriority) {
    const indicators = [
      indicator("completionRate", completionRate, "lt", t.completionPriority),
    ];
    return recommendation(
      challenge,
      "priority",
      "R1",
      indicators,
      explain(indicators),
    );
  }

  // R2: people complete it, but after errors or with many retries.
  const reinforce = [
    ...(firstTryRate < t.firstTryReinforce
      ? [indicator("firstTryRate", firstTryRate, "lt", t.firstTryReinforce)]
      : []),
    ...(retryRate >= t.retryReinforce
      ? [indicator("retryRate", retryRate, "gte", t.retryReinforce)]
      : []),
  ];
  if (reinforce.length > 0) {
    return recommendation(
      challenge,
      "reinforce",
      "R2",
      reinforce,
      explain(reinforce),
    );
  }

  // R3: most people get it right the first time, and few retry.
  if (
    firstTryRate >= t.firstTryConsolidated &&
    retryRate < t.retryConsolidated
  ) {
    const indicators = [
      indicator("firstTryRate", firstTryRate, "gte", t.firstTryConsolidated),
      indicator("retryRate", retryRate, "lt", t.retryConsolidated),
    ];
    return recommendation(
      challenge,
      "consolidated",
      "R3",
      indicators,
      explain(indicators),
    );
  }

  // R4: no rule above matched.
  const indicators = [
    indicator("completionRate", completionRate, "gte", t.completionPriority),
    indicator("firstTryRate", firstTryRate, "gte", t.firstTryReinforce),
    indicator("retryRate", retryRate, "lt", t.retryReinforce),
  ];
  return recommendation(
    challenge,
    "monitor",
    "R4",
    indicators,
    explain(indicators),
  );
}

/**
 * The recommendations of every challenge, in the order of `challenges`,
 * which is the funnel order. They are never sorted by level, so the list is
 * not a ranking.
 */
export function recommendTraining(
  challenges: DashboardChallengeDto[],
): DashboardRecommendationDto[] {
  return challenges.map(recommendFor);
}
