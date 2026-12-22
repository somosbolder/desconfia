import type { ChallengeId } from "./types";

/** Portuguese name of each challenge, from the competency map of #267. */
export const CHALLENGE_NAMES: Record<ChallengeId, string> = {
  "F1-INSTR": "Reparo de Instrução",
  "F1-EVID": "Reparo de Evidências",
  "F1-VERIF": "Reparo de Verificação",
  "F1-SUP": "Decisão de Supervisão",
  "F2-CONT": "Reparo de Contexto",
  "F2-AMB": "Reparo de Clareza",
  "F2-PROT": "Reparo de Protocolo",
  "F2-SUP": "Decisão de Supervisão",
};

/** Display order of the challenges, the same as the funnel. */
export const CHALLENGE_ORDER: ChallengeId[] = [
  "F1-INSTR",
  "F1-EVID",
  "F1-VERIF",
  "F1-SUP",
  "F2-CONT",
  "F2-AMB",
  "F2-PROT",
  "F2-SUP",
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
  boss: "A luta mede o jogo, não uma competência de uso de IA. Por isso fica fora do diagnóstico, do funil e das recomendações.",
  bossCompletion:
    "Pessoas que derrotaram o chefe divididas pelas que começaram a luta.",
  bossAttempts:
    "Mediana de lutas por pessoa, entre quem terminou pelo menos uma.",
  bossDuration:
    "Mediana do tempo da primeira luta vencida, entre quem derrotou o chefe.",
  tokens:
    "Tokens de IA são coletados no mapa e pagam o terminal de Supervisão no andar 4.",
  tokensCollected:
    "Média de tokens diferentes por pessoa, entre quem coletou algum. Jogar a fase de novo não conta o mesmo token duas vezes.",
  tokensSpent:
    "Média gasta no terminal de Supervisão, na primeira vez que ele liga para cada pessoa.",
  tokensFullCost:
    "Pessoas que tinham tokens para o custo inteiro do terminal divididas pelas que o ligaram.",
  funnel:
    "Pessoas distintas que chegaram a cada etapa. A porcentagem é sobre quem iniciou a fase.",
  benchmark:
    "Tentativas por desafio da sua instituição ao lado das de todas as pessoas que jogaram o DesconfIA no mesmo período e fase.",
  benchmarkAttempts:
    "Tentativa é cada resposta enviada num desafio. As tentativas de uma pessoa somam todas as partidas dela no período. A distribuição conta quem fez pelo menos uma tentativa.",
  benchmarkRetry:
    "Retry é ter 2 ou mais tentativas no mesmo desafio, a mesma definição da tabela de diagnóstico. Errar e tentar de novo faz parte do aprendizado. O número não é nota e não mede toda a competência de uma pessoa.",
  benchmarkOverall:
    "O geral inclui todas as pessoas que jogaram o DesconfIA no período, de qualquer instituição ou sem convite, inclusive as da sua. Ele não tem filtro de grupo e só aparece quando há pelo menos 10 pessoas de fora da sua instituição.",
  benchmarkVerification:
    "No Reparo de Verificação, cada trecho avaliado conta como uma tentativa. Por isso quem acerta tudo de primeira pode aparecer com retry. A correção está na issue #410.",
  recommendations:
    "Regras fixas sobre as taxas agregadas de cada desafio. Não avaliam pessoas e não comparam grupos.",
} as const;
