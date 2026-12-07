import type { ChallengeId } from "./types";

/** Portuguese name of each challenge, from the competency map of #267. */
export const CHALLENGE_NAMES: Record<ChallengeId, string> = {
  "F1-INSTR": "Reparo de Instrução",
  "F1-EVID": "Reparo de Evidências",
  "F1-VERIF": "Reparo de Verificação",
  "F1-SUP": "Decisão de Supervisão",
};

/** Display order of the challenges, the same as the funnel. */
export const CHALLENGE_ORDER: ChallengeId[] = [
  "F1-INSTR",
  "F1-EVID",
  "F1-VERIF",
  "F1-SUP",
];

/**
 * One line per indicator explaining how the back computes it. The text
 * follows the metrics contract of #267 and of `GET /dashboard/metrics`.
 */
export const INDICATOR_HELP = {
  uniquePlayers:
    "Pessoas distintas que começaram a jogar no período, contadas pelo identificador anônimo do navegador.",
  sessions:
    "Sessões de jogo distintas iniciadas no período. Uma pessoa pode abrir mais de uma.",
  phaseCompletion:
    "Pessoas que concluíram a fase divididas pelas que a iniciaram.",
  phaseDuration:
    "Mediana do tempo de jogo registrado na conclusão da fase, entre quem concluiu.",
  playersWithRetry:
    "Pessoas com 2 ou mais tentativas em algum desafio divididas pelas que iniciaram algum desafio.",
  challengeStarted: "Pessoas distintas que abriram o desafio.",
  challengeCompletion:
    "Pessoas que concluíram o desafio divididas pelas que o iniciaram.",
  challengeRetry:
    "Pessoas com 2 ou mais tentativas divididas pelas que iniciaram o desafio.",
  challengeTotalRetries:
    "Soma das tentativas além da primeira, pessoa a pessoa. Conta tentativas, não pessoas.",
  challengeAttempts: "Média e mediana de tentativas por pessoa no desafio.",
  challengeFirstTry:
    "Pessoas que acertaram na primeira tentativa divididas pelas que fizeram alguma tentativa.",
  challengeDuration:
    "Mediana do tempo de resolução registrado na conclusão do desafio, entre quem concluiu.",
  funnel:
    "Pessoas distintas que chegaram a cada etapa. A porcentagem é sobre quem iniciou a fase.",
} as const;
