import type { ChallengeMetrics, DashboardMetrics } from "./types";

function challenge(
  id: ChallengeMetrics["id"],
  step: ChallengeMetrics["step"],
  started: number,
): ChallengeMetrics {
  return {
    id,
    step,
    phase: "level_01",
    started,
    insufficient: false,
    completed: started - 2,
    completionRate: (started - 2) / started,
    playersWithRetry: 5,
    retryRate: 5 / started,
    totalRetries: 9,
    avgAttempts: 1.6,
    medianAttempts: 1,
    firstTryRate: 0.7,
    medianDurationMs: 95_000,
  };
}

/**
 * A `GET /dashboard/metrics` answer for tests, with corporate example
 * groups. Pass overrides for the fields a test cares about.
 */
export function buildMetrics(
  overrides: Partial<DashboardMetrics> = {},
): DashboardMetrics {
  return {
    institutionSlug: "empresa-exemplo",
    filters: { from: "2026-10-20", to: "2026-11-18", group: null, phase: null },
    generatedAt: "2026-11-18T15:00:00.000Z",
    lastEventAt: "2026-11-18T14:30:00.000Z",
    sample: { players: 42, sessions: 57, insufficient: false, minimum: 10 },
    summary: {
      uniquePlayers: 42,
      sessions: 57,
      playersWithRetry: 18,
      playersWithRetryRate: 18 / 40,
    },
    phases: [
      {
        phase: "level_01",
        started: 40,
        insufficient: false,
        completed: 30,
        completionRate: 0.75,
        medianDurationMs: 1_260_000,
      },
    ],
    challenges: [
      challenge("F1-SUP", "supervision", 31),
      challenge("F1-INSTR", "prompt", 40),
      challenge("F1-EVID", "grounding", 36),
      challenge("F1-VERIF", "verification", 33),
    ],
    funnel: [
      { id: "level_01:start", label: "Início da Fase 1", players: 40 },
      { id: "F1-INSTR", label: "Reparo de Instrução", players: 40 },
      { id: "F1-EVID", label: "Reparo de Evidências", players: 36 },
      { id: "F1-VERIF", label: "Reparo de Verificação", players: 33 },
      { id: "F1-SUP", label: "Decisão de Supervisão", players: 31 },
      { id: "level_01:complete", label: "Conclusão da Fase 1", players: 30 },
    ],
    groups: [
      { groupSlug: "equipe-vendas", players: 25, insufficient: false },
      { groupSlug: "rh-lideranca", players: 6, insufficient: true },
    ],
    ...overrides,
  };
}
