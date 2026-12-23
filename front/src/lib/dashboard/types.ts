/**
 * Response of `GET /api/v1/dashboard/metrics` on the back, fixed by the
 * dashboard contract shared by #274 and #277. Rates are fractions from 0 to
 * 1. The institution comes from the access token, never from the query.
 * A row with `insufficient: true` has fewer than 10 players who started, and
 * every number in it but `started` is null.
 */
export type ChallengeId =
  | "F1-INSTR"
  | "F1-EVID"
  | "F1-VERIF"
  | "F1-SUP"
  | "F2-CONT"
  | "F2-AMB"
  | "F2-PROT"
  | "F2-SUP";

export type ChallengeStep =
  | "prompt"
  | "grounding"
  | "verification"
  | "supervision"
  | "context"
  | "ambiguity"
  | "protocol";

export interface PhaseMetrics {
  /** `level_id`, like `level_01`. */
  phase: string;
  started: number;
  insufficient: boolean;
  completed: number | null;
  completionRate: number | null;
  medianDurationMs: number | null;
}

export interface ChallengeMetrics {
  id: ChallengeId;
  step: ChallengeStep;
  phase: string;
  started: number;
  insufficient: boolean;
  completed: number | null;
  completionRate: number | null;
  playersWithRetry: number | null;
  retryRate: number | null;
  totalRetries: number | null;
  avgAttempts: number | null;
  medianAttempts: number | null;
  firstTryRate: number | null;
  medianDurationMs: number | null;
}

export interface FunnelStepMetrics {
  /** `level_01:start`, `F1-INSTR`, ..., `level_01:complete`. */
  id: string;
  /** Portuguese label, like "Início da Fase 1". */
  label: string;
  /** null on a challenge or phase completion that fewer than 10 started. */
  players: number | null;
}

/** The funnel of one phase. */
export interface PhaseFunnel {
  phase: string;
  steps: FunnelStepMetrics[];
}

/**
 * The boss fight of a phase, apart from the challenges because it is not a
 * competence. With `insufficient: true` every number but `started` is null.
 */
export interface BossMetrics {
  phase: string;
  started: number;
  insufficient: boolean;
  completed: number | null;
  completionRate: number | null;
  medianAttempts: number | null;
  medianDurationMs: number | null;
}

/**
 * AI tokens of a phase. `avgCollected` is null with fewer than 10
 * collectors. `spenders` had the paid terminal turned on.
 */
export interface TokenMetrics {
  phase: string;
  collectors: number;
  avgCollected: number | null;
  spenders: number;
}

export interface GroupOption {
  groupSlug: string;
  players: number;
  insufficient: boolean;
}

export interface DashboardMetrics {
  institutionSlug: string;
  filters: {
    from: string;
    to: string;
    group: string | null;
    phase: string | null;
  };
  generatedAt: string;
  lastEventAt: string | null;
  sample: {
    players: number;
    sessions: number;
    insufficient: boolean;
    minimum: number;
  };
  summary: {
    uniquePlayers: number;
    sessions: number;
    /** Null when the sample is insufficient. */
    playersWithRetry: number | null;
    playersWithRetryRate: number | null;
  };
  phases: PhaseMetrics[];
  challenges: ChallengeMetrics[];
  // The three lists below are missing while a deploy has the new front and
  // the old back.
  /** One per phase of `phases`, in the same order. */
  funnels?: PhaseFunnel[];
  /** One per phase of `phases` that has a boss. */
  bosses?: BossMetrics[];
  /** One per phase of `phases`. */
  tokens?: TokenMetrics[];
  groups: GroupOption[];
  /** One per challenge, in funnel order. Empty when the sample is insufficient. */
  recommendations: TrainingRecommendation[];
}

/**
 * Class of a recommendation. `insufficient` is the rule R0: a challenge
 * with too few people gets no classification. The rules are in
 * `docs/tecnico/recomendacoes-de-capacitacao.md`.
 */
export type RecommendationLevel =
  | "priority"
  | "reinforce"
  | "consolidated"
  | "monitor"
  | "insufficient";

export interface RecommendationIndicator {
  key: "completionRate" | "firstTryRate" | "retryRate";
  /** The challenge's rate, from 0 to 1. */
  value: number;
  comparison: "lt" | "gte";
  /** The rule's threshold, from 0 to 1. */
  threshold: number;
}

export interface TrainingRecommendation {
  challengeId: ChallengeId;
  step: ChallengeStep;
  phase: string;
  level: RecommendationLevel;
  rule: "R0" | "R1" | "R2" | "R3" | "R4";
  /** The indicators that made the rule match. Empty on R0. */
  indicators: RecommendationIndicator[];
  /** Why, in Portuguese, written by the back from the indicators. */
  reason: string;
  /** The T&D action, in Portuguese. */
  action: string;
}

/** Bucket of the attempts distribution: 1, 2, 3, or 4 or more attempts. */
export type AttemptBucket = "1" | "2" | "3" | "4+";

/**
 * One side of the retry comparison, the institution or every player. With
 * `insufficient: true` every number but `started` is null and the
 * distribution is empty. `started` is null when the back hides the whole side.
 */
export interface BenchmarkSide {
  started: number | null;
  insufficient: boolean;
  attempted: number | null;
  firstTryCorrect: number | null;
  firstTryRate: number | null;
  playersWithRetry: number | null;
  retryRate: number | null;
  distribution: {
    attempts: AttemptBucket;
    players: number;
    rate: number | null;
  }[];
}

export interface BenchmarkChallenge {
  id: ChallengeId;
  step: ChallengeStep;
  phase: string;
  institution: BenchmarkSide;
  overall: BenchmarkSide;
}

/**
 * Response of `GET /api/v1/dashboard/benchmark` on the back, from #388. The
 * group filter applies only to the institution side. The overall side has
 * every player of the DesconfIA in the period and phase, and the back hides
 * it with fewer than 10 players outside the institution.
 */
export interface DashboardBenchmark {
  filters: DashboardMetrics["filters"];
  generatedAt: string;
  minimum: number;
  institution: { players: number; insufficient: boolean };
  overall: { players: number | null; insufficient: boolean };
  challenges: BenchmarkChallenge[];
}

/** Query of the metrics request. Every field is optional on the back. */
export interface DashboardQuery {
  from?: string;
  to?: string;
  group?: string;
  phase?: string;
}

/** Period picked in the filter bar. */
export type DateRange =
  | { type: "7d" }
  | { type: "30d" }
  | { type: "90d" }
  | { type: "custom"; start: string; end: string };
