import type {
  BenchmarkSide,
  ChallengeMetrics,
  DashboardBenchmark,
  DashboardMetrics,
} from "./types";

function challenge(
  id: ChallengeMetrics["id"],
  step: ChallengeMetrics["step"],
  started: number,
  phase = "level_01",
): ChallengeMetrics {
  return {
    id,
    step,
    phase,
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
    funnels: [
      {
        phase: "level_01",
        steps: [
          { id: "level_01:start", label: "Início da Fase 1", players: 40 },
          { id: "F1-INSTR", label: "Reparo de Instrução", players: 40 },
          { id: "F1-EVID", label: "Reparo de Evidências", players: 36 },
          { id: "F1-VERIF", label: "Reparo de Verificação", players: 33 },
          { id: "F1-SUP", label: "Decisão de Supervisão", players: 31 },
          {
            id: "level_01:complete",
            label: "Conclusão da Fase 1",
            players: 30,
          },
        ],
      },
    ],
    bosses: [],
    tokens: [
      {
        phase: "level_01",
        collectors: 38,
        avgCollected: 3.4,
        spenders: 31,
        avgSpent: 2.6,
        fullCost: 25,
        fullCostRate: 25 / 31,
      },
    ],
    groups: [
      { groupSlug: "equipe-vendas", players: 25, insufficient: false },
      { groupSlug: "rh-lideranca", players: 6, insufficient: true },
    ],
    recommendations: [
      {
        challengeId: "F1-INSTR",
        step: "prompt",
        phase: "level_01",
        level: "reinforce",
        rule: "R2",
        indicators: [
          { key: "retryRate", value: 0.45, comparison: "gte", threshold: 0.4 },
        ],
        reason: "Pessoas com retry de 45%, no limiar ou acima de 40%.",
        action:
          "Reforce prompt estruturado e ambiguidade com prática guiada. Oficina de escrita de instruções.",
      },
      {
        challengeId: "F1-SUP",
        step: "supervision",
        phase: "level_01",
        level: "insufficient",
        rule: "R0",
        indicators: [],
        reason: "Dados insuficientes para recomendar.",
        action: "Dados insuficientes para recomendar.",
      },
    ],
    ...overrides,
  };
}

/** `buildMetrics` with the Fase 2 played too. */
export function buildTwoPhaseMetrics(): DashboardMetrics {
  const base = buildMetrics();
  return {
    ...base,
    phases: [
      ...base.phases,
      {
        phase: "level_02",
        started: 24,
        insufficient: false,
        completed: 12,
        completionRate: 0.5,
        medianDurationMs: 1_500_000,
      },
    ],
    challenges: [
      challenge("F2-SUP", "supervision", 13, "level_02"),
      challenge("F2-CONT", "context", 24, "level_02"),
      challenge("F2-AMB", "ambiguity", 20, "level_02"),
      challenge("F2-PROT", "protocol", 16, "level_02"),
      ...base.challenges,
    ],
    bosses: [
      {
        phase: "level_02",
        started: 15,
        insufficient: false,
        completed: 12,
        completionRate: 0.8,
        medianAttempts: 2,
        medianDurationMs: 95_000,
      },
    ],
    tokens: [
      ...base.tokens,
      {
        phase: "level_02",
        collectors: 20,
        avgCollected: 2.5,
        spenders: 6,
        avgSpent: null,
        fullCost: null,
        fullCostRate: null,
      },
    ],
    funnels: [
      ...base.funnels,
      {
        phase: "level_02",
        steps: [
          { id: "level_02:start", label: "Início da Fase 2", players: 24 },
          { id: "F2-CONT", label: "Reparo de Contexto", players: 22 },
          { id: "F2-AMB", label: "Reparo de Clareza", players: 18 },
          { id: "F2-PROT", label: "Reparo de Protocolo", players: 14 },
          { id: "F2-SUP", label: "Decisão de Supervisão", players: 11 },
          {
            id: "level_02:complete",
            label: "Conclusão da Fase 2",
            players: 11,
          },
        ],
      },
    ],
  };
}

/** A side of the retry comparison with enough players to show it. */
export function benchmarkSide(
  started: number,
  counts: [number, number, number, number],
  firstTryCorrect: number,
): BenchmarkSide {
  const attempted = counts.reduce((sum, n) => sum + n, 0);
  const playersWithRetry = attempted - counts[0];
  const buckets = ["1", "2", "3", "4+"] as const;
  return {
    started,
    insufficient: false,
    attempted,
    firstTryCorrect,
    firstTryRate: firstTryCorrect / attempted,
    playersWithRetry,
    retryRate: playersWithRetry / started,
    distribution: buckets.map((attempts, index) => ({
      attempts,
      players: counts[index],
      rate: counts[index] / attempted,
    })),
  };
}

/** A side the back hid, with fewer than 10 players. */
export function hiddenSide(started: number | null = null): BenchmarkSide {
  return {
    started,
    insufficient: true,
    attempted: null,
    firstTryCorrect: null,
    firstTryRate: null,
    playersWithRetry: null,
    retryRate: null,
    distribution: [],
  };
}

/** A `GET /dashboard/benchmark` answer for tests. */
export function buildBenchmark(
  overrides: Partial<DashboardBenchmark> = {},
): DashboardBenchmark {
  return {
    filters: { from: "2026-10-20", to: "2026-11-18", group: null, phase: null },
    generatedAt: "2026-11-18T15:00:00.000Z",
    minimum: 10,
    institution: { players: 42, insufficient: false },
    overall: { players: 380, insufficient: false },
    challenges: [
      {
        id: "F1-INSTR",
        step: "prompt",
        phase: "level_01",
        institution: benchmarkSide(40, [16, 12, 6, 4], 16),
        overall: benchmarkSide(360, [170, 100, 50, 20], 160),
      },
      {
        id: "F1-EVID",
        step: "grounding",
        phase: "level_01",
        institution: benchmarkSide(36, [20, 10, 4, 2], 20),
        overall: benchmarkSide(330, [200, 80, 30, 10], 195),
      },
      {
        id: "F1-VERIF",
        step: "verification",
        phase: "level_01",
        institution: benchmarkSide(33, [3, 10, 15, 5], 3),
        overall: benchmarkSide(300, [30, 90, 130, 40], 28),
      },
      {
        id: "F1-SUP",
        step: "supervision",
        phase: "level_01",
        institution: hiddenSide(7),
        overall: benchmarkSide(290, [250, 30, 8, 2], 250),
      },
    ],
    ...overrides,
  };
}
