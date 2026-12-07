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

/** The phase the funnel shows when the request has no phase filter. */
export const DEFAULT_PHASE = "level_01";

export type ChallengeStep =
  | "prompt"
  | "grounding"
  | "verification"
  | "supervision";
export type ChallengeId = "F1-INSTR" | "F1-EVID" | "F1-VERIF" | "F1-SUP";

/**
 * The four challenges of a phase, in funnel order. Each `step` of the game
 * is one competence on the dashboard. `puzzle` is not a competence and is
 * left out.
 */
export const CHALLENGES: ReadonlyArray<{
  id: ChallengeId;
  step: ChallengeStep;
  name: string;
}> = [
  { id: "F1-INSTR", step: "prompt", name: "Reparo de Instrução" },
  { id: "F1-EVID", step: "grounding", name: "Reparo de Evidências" },
  { id: "F1-VERIF", step: "verification", name: "Reparo de Verificação" },
  { id: "F1-SUP", step: "supervision", name: "Decisão de Supervisão" },
];

export const CHALLENGE_STEPS = CHALLENGES.map((c) => c.step);
