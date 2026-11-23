# Indicadores do dashboard

> Como o back calcula os indicadores do dashboard institucional. Task [#274](https://github.com/bolder42/desconfia/issues/274), épico [#267](https://github.com/bolder42/desconfia/issues/267). Os eventos estão no [dicionário de dados](./dicionario-de-dados.md). Data de referência: 18/11/2026.

## Resumo

- `GET /api/v1/dashboard/metrics` devolve os indicadores de uma instituição, calculados no Postgres a partir de `game_event`.
- A rota exige o token de acesso de uma conta de instituição com onboarding concluído. A instituição sai do token, nunca da query. Sem token, `401`. Conta que não é de instituição ou sem `institutionSlug`, `403`.
- Todo número de pessoas conta jogadores únicos, pelo `userId`. Tentativas e eventos nunca entram no lugar de pessoas.
- Taxas são frações de 0 a 1. Quando o denominador é zero, a taxa é `null`.
- Escopo com menos de 10 jogadores vem com `insufficient: true`, e a resposta leva só `sample` e a contagem de jogadores e sessões em `summary`. `phases`, `challenges` e `funnel` vêm vazios, e as taxas, nulas. O épico pede esconder os segmentos pequenos, então esses números nem saem do back.
- Num escopo com 10 jogadores ou mais, uma fase ou um desafio com menos de 10 jogadores que começaram vem com `insufficient: true`. A linha mantém `started` e leva `null` em todos os outros números.
- O código fica em `back/src/modules/dashboard`. O SQL está em `dashboard-metrics.sql.ts`.

## Filtros

Todos opcionais. Filtro com formato inválido ou desconhecido responde `400`.

| Parâmetro | Formato | Padrão |
|---|---|---|
| `from` | `YYYY-MM-DD`, inclusivo | 29 dias antes de `to`, para dar 30 dias com `to` |
| `to` | `YYYY-MM-DD`, inclusivo | Hoje |
| `group` | `groupSlug` | Todos os grupos |
| `phase` | `level_id`, como `level_01` | Todas as fases |

- Os dias vão de meia-noite a meia-noite no horário de Brasília. Um evento às 23h de 31/10 em Brasília, que é 02h de 01/11 em UTC, fica fora de um filtro que começa em 01/11.
- O período usa `timestamp`, a hora do cliente quando o evento disparou. A ingestão só aceita um `timestamp` entre 7 dias atrás e 5 minutos à frente do relógio do servidor, então o cliente não consegue jogar um evento para fora da janela em que ele de fato chegou. A hora do cliente fica no período porque um evento que esperou na fila do front, sem rede, pertence ao dia em que a pessoa jogou, não ao dia em que chegou.
- `from` depois de `to`, ou uma data que não existe, como `2026-02-30`, responde `400`.

## Escopo

O escopo são os eventos da instituição no período, no grupo e na fase pedidos. Cada consulta começa dele, então nenhuma lê evento de outra instituição. As quatro consultas rodam numa única transação `REPEATABLE READ` somente leitura, para contarem os mesmos eventos.

| Campo | Definição |
|---|---|
| `sample.players` e `summary.uniquePlayers` | `userId` distintos no escopo. Todo evento tem `userId`, porque a ingestão recusa evento sem o cookie do jogador |
| `sample.sessions` e `summary.sessions` | `sessionId` distintos no escopo |
| `lastEventAt` | Maior `createdAt` do escopo, a hora em que o back recebeu o último evento, ou `null`. É a data da última atualização que a #274 pede |
| `groups` | Grupos com eventos no período e na fase, com os jogadores de cada um. Ignora o filtro de grupo, para a lista não encolher ao grupo escolhido |

## Desafios e fases

Os desafios são os quatro reparos de cada fase, identificados pelo `step`. O `puzzle` dos andares não é desafio e não entra em nenhum indicador.

| `step` | `id` | Nome |
|---|---|---|
| `prompt` | `F1-INSTR` | Reparo de Instrução |
| `grounding` | `F1-EVID` | Reparo de Evidências |
| `verification` | `F1-VERIF` | Reparo de Verificação |
| `supervision` | `F1-SUP` | Decisão de Supervisão |

A fase é o `level_id`. `step = level` marca o início e a conclusão da fase.

### Coorte

Cada indicador de um desafio ou de uma fase conta só os jogadores com `progression_start` daquele desafio ou fase no escopo. Quem começou antes do período e tentou ou concluiu dentro dele fica fora. Assim nenhuma taxa passa de 1.

### Tentativas

Tentativa é uma linha de `progression_attempt`. Um evento reenviado é gravado uma vez, porque `eventId` é único, então cada linha é uma tentativa real. As tentativas de um jogador num desafio somam todas as sessões dele no escopo.

### Por desafio

| Campo | Definição |
|---|---|
| `started` | Jogadores com `progression_start` |
| `completed` | Jogadores da coorte com `progression_complete` |
| `completionRate` | `completed / started` |
| `playersWithRetry` | Jogadores da coorte com 2 ou mais tentativas |
| `retryRate` | `playersWithRetry / started` |
| `totalRetries` | Soma de `max(tentativas - 1, 0)` por jogador da coorte |
| `avgAttempts` e `medianAttempts` | Média e mediana das tentativas por jogador, entre os da coorte com pelo menos uma tentativa |
| `firstTryRate` | Jogadores cuja tentativa `attempt = 1` mais antiga teve `is_correct = true`, sobre os jogadores da coorte com pelo menos uma tentativa |
| `medianDurationMs` | Mediana do `duration_ms` da primeira conclusão de cada jogador da coorte |

### Por fase

| Campo | Definição |
|---|---|
| `started` | Jogadores com `progression_start` e `step = level` |
| `completed` | Jogadores da coorte com `progression_complete` e `step = level` |
| `completionRate` | `completed / started` |
| `medianDurationMs` | Mediana do `duration_ms` da primeira conclusão da fase de cada jogador da coorte |

`phases` traz cada fase com eventos de progressão no escopo. A fase do filtro, ou `level_01` sem filtro, aparece sempre, mesmo zerada. `challenges` traz os quatro desafios de cada fase de `phases`.

### Resumo

| Campo | Definição |
|---|---|
| `playersWithRetry` | Jogadores com 2 ou mais tentativas em algum desafio que começaram no escopo |
| `playersWithRetryRate` | `playersWithRetry` sobre os jogadores que começaram algum desafio |

### Funil

Ordem fixa: início da fase, os quatro desafios e a conclusão da fase. A fase é a do filtro, ou `level_01` sem filtro.

| `id` | `players` |
|---|---|
| `level_01:start` | `started` da fase |
| `F1-INSTR`, `F1-EVID`, `F1-VERIF`, `F1-SUP` | `completed` de cada desafio |
| `level_01:complete` | `completed` da fase |

Um desafio ou uma fase com menos de 10 jogadores que começaram leva `null` em `players`, como em `phases` e `challenges`. O início da fase mostra sempre quantos começaram.

## Decisões tomadas

- **Funil de aprendizagem.** Cada desafio conta quem o concluiu. A entrada do funil é quem iniciou a fase, e a saída, quem a concluiu. Decisão da PO de 19/11/2026.
- **Tentativas.** Cada tentativa conta uma vez e pertence a uma pessoa. Uma pessoa pode ter várias tentativas, com resultados diferentes, inclusive ao jogar a fase de novo, e todas somam. Decisão da PO de 19/11/2026.
- **Fonte do tempo.** O épico pede não usar só a hora do cliente. A ingestão confere o `timestamp` contra o relógio do servidor, a data da última atualização vem do `createdAt` do servidor, e o período e as durações seguem com a hora do cliente, já limitada pela ingestão. Decisão de 19/11/2026.
- **Amostra pequena.** Abaixo de 10 jogadores o back não manda os números, em vez de só marcar `insufficient`. Decisão de 19/11/2026.
