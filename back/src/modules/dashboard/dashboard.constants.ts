/** A group or scope with fewer players than this is an insufficient sample. */
export const MINIMUM_SAMPLE = 10;

/**
 * Time zone of the `from` and `to` dates. A day of the filter runs from
 * midnight to midnight in Brasília time, so an event at 22h local time
 * falls on the day the institution sees on the clock.
 */
export const DASHBOARD_TIME_ZONE = "America/Sao_Paulo";

/** Length of the default period, today included. */
export const DEFAULT_PERIOD_DAYS = 30;

/** The phase the response always shows when the request has no phase filter. */
export const DEFAULT_PHASE = "level_01";

export type ChallengeStep =
  | "prompt"
  | "grounding"
  | "verification"
  | "supervision"
  | "context"
  | "ambiguity"
  | "protocol";
export type ChallengeId =
  | "F1-INSTR"
  | "F1-EVID"
  | "F1-VERIF"
  | "F1-SUP"
  | "F2-CONT"
  | "F2-AMB"
  | "F2-PROT"
  | "F2-SUP";

export interface Challenge {
  id: ChallengeId;
  step: ChallengeStep;
  name: string;
}

/**
 * The challenges of each phase, in funnel order. Each `step` of the game is
 * one competence on the dashboard. The ids exist only here: the events carry
 * `level_id` and `step`. `puzzle` is not a competence and is left out.
 */
export const PHASE_CHALLENGES: Readonly<Record<string, readonly Challenge[]>> =
  {
    level_01: [
      { id: "F1-INSTR", step: "prompt", name: "Reparo de Instrução" },
      { id: "F1-EVID", step: "grounding", name: "Reparo de Evidências" },
      { id: "F1-VERIF", step: "verification", name: "Reparo de Verificação" },
      { id: "F1-SUP", step: "supervision", name: "Decisão de Supervisão" },
    ],
    level_02: [
      { id: "F2-CONT", step: "context", name: "Reparo de Contexto" },
      { id: "F2-AMB", step: "ambiguity", name: "Reparo de Clareza" },
      { id: "F2-PROT", step: "protocol", name: "Reparo de Protocolo" },
      { id: "F2-SUP", step: "supervision", name: "Decisão de Supervisão" },
    ],
  };

/** The challenges of a phase. A phase without any has only its own row. */
export function challengesOf(phase: string): readonly Challenge[] {
  return PHASE_CHALLENGES[phase] ?? [];
}

/**
 * The phases with a boss fight. The fight is not a competence, so it has its
 * own indicator and stays out of the challenges, the funnel and the retry.
 */
export const BOSS_STEP = "boss";
export const BOSS_PHASES: readonly string[] = ["level_02"];

const ALL_CHALLENGES = Object.values(PHASE_CHALLENGES).flat();

export const CHALLENGE_IDS = ALL_CHALLENGES.map((c) => c.id);
export const CHALLENGE_STEPS = [...new Set(ALL_CHALLENGES.map((c) => c.step))];
