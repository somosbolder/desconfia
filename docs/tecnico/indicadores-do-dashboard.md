# Indicadores do dashboard

> Como o back calcula os indicadores do dashboard institucional. Task [#274](https://github.com/bolder42/desconfia/issues/274), épico [#267](https://github.com/bolder42/desconfia/issues/267). Os eventos estão no [dicionário de dados](./dicionario-de-dados.md). Data de referência: 18/11/2026.

## Resumo

- `GET /api/v1/dashboard/metrics` devolve os indicadores de uma instituição, calculados no Postgres a partir de `game_event`.
- A rota exige o token de acesso de uma conta de instituição com onboarding concluído. A instituição sai do token, nunca da query. Sem token, `401`. Conta que não é de instituição ou sem `institutionSlug`, `403`.
- Todo número de pessoas conta jogadores únicos, pelo `userId`. Tentativas e eventos nunca entram no lugar de pessoas.
- Taxas são frações de 0 a 1. Quando o denominador é zero, a taxa é `null`.
- Escopo com menos de 10 jogadores vem com `insufficient: true`, e a resposta leva só `sample` e a contagem de jogadores e sessões em `summary`. `phases`, `challenges`, `funnels`, `bosses`, `tokens` e `recommendations` vêm vazios, e as taxas, nulas. O épico pede esconder os segmentos pequenos, então esses números nem saem do back.
- Num escopo com 10 jogadores ou mais, uma fase ou um desafio com menos de 10 jogadores que começaram vem com `insufficient: true`. A linha mantém `started` e leva `null` em todos os outros números.
- `GET /api/v1/dashboard/benchmark` compara as tentativas por desafio da instituição com as de todas as pessoas que jogaram, da issue [#388](https://github.com/bolder42/desconfia/issues/388). As regras estão em [Comparação com o geral](#comparação-com-o-geral).
- O código fica em `back/src/modules/dashboard`. O SQL está em `dashboard-metrics.sql.ts`.
- A resposta também traz `recommendations`, uma recomendação de capacitação por desafio. As regras estão em [recomendações de capacitação](./recomendacoes-de-capacitacao.md).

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

O escopo são os eventos da instituição no período, no grupo e na fase pedidos. Cada consulta começa dele, então nenhuma lê evento de outra instituição. As cinco consultas rodam numa única transação `REPEATABLE READ` somente leitura, para contarem os mesmos eventos.

| Campo | Definição |
|---|---|
| `sample.players` e `summary.uniquePlayers` | `userId` distintos no escopo. Todo evento tem `userId`, porque a ingestão recusa evento sem o cookie do jogador |
| `sample.sessions` e `summary.sessions` | `sessionId` distintos no escopo |
| `lastEventAt` | Maior `createdAt` do escopo, a hora em que o back recebeu o último evento, ou `null`. É a data da última atualização que a #274 pede |
| `groups` | Grupos com eventos no período e na fase, com os jogadores de cada um. Ignora o filtro de grupo, para a lista não encolher ao grupo escolhido |

## Desafios e fases

Cada fase tem quatro desafios, os reparos dela, identificados por `level_id` e `step`. O `puzzle` dos andares não é desafio e não entra em nenhum indicador. Um `step` que não é desafio da fase também fica fora, menos o `boss`, que tem indicador próprio na seção [Chefe](#chefe). Os ids existem só no dashboard. Os eventos levam `level_id` e `step`. A lista fica em `PHASE_CHALLENGES`, em `dashboard.constants.ts`.

| Fase | `step` | `id` | Nome |
|---|---|---|---|
| `level_01` | `prompt` | `F1-INSTR` | Reparo de Instrução |
| `level_01` | `grounding` | `F1-EVID` | Reparo de Evidências |
| `level_01` | `verification` | `F1-VERIF` | Reparo de Verificação |
| `level_01` | `supervision` | `F1-SUP` | Decisão de Supervisão |
| `level_02` | `context` | `F2-CONT` | Reparo de Contexto |
| `level_02` | `ambiguity` | `F2-AMB` | Reparo de Clareza |
| `level_02` | `protocol` | `F2-PROT` | Reparo de Protocolo |
| `level_02` | `supervision` | `F2-SUP` | Decisão de Supervisão |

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

`funnels` traz um funil para cada fase de `phases`, na mesma ordem. Cada um tem `phase` e `steps`, em ordem fixa: início da fase, os quatro desafios e a conclusão da fase. O exemplo é o da Fase 1.

| `id` | `players` |
|---|---|
| `level_01:start` | `started` da fase |
| `F1-INSTR`, `F1-EVID`, `F1-VERIF`, `F1-SUP` | `completed` de cada desafio |
| `level_01:complete` | `completed` da fase |

Um desafio ou uma fase com menos de 10 jogadores que começaram leva `null` em `players`, como em `phases` e `challenges`. O início da fase mostra sempre quantos começaram.

### Chefe

`bosses` traz a luta contra o chefe, uma linha para cada fase de `phases` que tem chefe. Hoje só a `level_02` tem. A luta fica fora de `challenges`, de `funnels`, de `recommendations`, da comparação com o geral e do retry do resumo. A coorte é a mesma dos desafios, com `step = boss`.

| Campo | Definição |
|---|---|
| `started` | Jogadores com `progression_start` da luta |
| `completed` | Jogadores da coorte com `progression_complete` da luta |
| `completionRate` | `completed / started` |
| `medianAttempts` | Mediana de `progression_attempt` por jogador, entre os da coorte com pelo menos um. O evento sai no fim da luta |
| `medianDurationMs` | Mediana do `duration_ms` da primeira luta vencida de cada jogador da coorte |

Com menos de 10 jogadores em `started`, `insufficient` é `true` e os outros números vêm `null`.

### Tokens de IA

`tokens` traz uma linha para cada fase de `phases`. Quem coletou e quem gastou são contados à parte, sem a coorte dos desafios.

| Campo | Definição |
|---|---|
| `collectors` | Jogadores com pelo menos um `token_collect` na fase |
| `avgCollected` | Média de `token_id` distintos por jogador de `collectors`. Coletar o mesmo token em outra partida não conta de novo |
| `spenders` | Jogadores com pelo menos um `token_spend` na fase. São os que ligaram o terminal de Supervisão |

Com menos de 10 jogadores em `collectors`, `avgCollected` vem `null`. `spenders` é só uma contagem de pessoas e aparece sempre, como `started` nos desafios.

O valor gasto não vira indicador. O elevador do andar 4 só abre com os tokens do custo inteiro, então todo gasto em produção é igual ao custo.

Quem não coletou nenhum token fica fora de `avgCollected`. A API só recebe `token_collect` desde a [#461](https://github.com/bolder42/desconfia/pull/461), então uma partida anterior não tem esse evento e não dá para separar os dois casos.

## Comparação com o geral

`GET /api/v1/dashboard/benchmark` aceita os mesmos filtros e exige o mesmo token de `/metrics`. Ela põe lado a lado, por desafio, as tentativas da instituição e as de todas as pessoas que jogaram o DesconfIA. O serviço fica em `dashboard-benchmark.service.ts`.

### Os dois lados

| Lado | Quem entra | Filtros |
|---|---|---|
| `institution` | Os eventos da instituição do token, como em `/metrics` | Período, fase e grupo |
| `overall` | Todos os eventos com consentimento de medição, de qualquer instituição ou sem convite, inclusive os da própria instituição | Período e fase. Grupo não se aplica, porque grupos só existem dentro de uma instituição |

O lado `overall` é a única consulta do módulo sem o filtro `"institutionSlug" = $1`. Ela usa o slug só para marcar quais jogadores são da instituição, e a resposta leva só contagens. Nenhum slug de instituição ou de grupo sai do back.

### Retry

A definição é a mesma de `/metrics` e da tabela de diagnóstico, validada na [#364](https://github.com/bolder42/desconfia/issues/364):

- Tentativa é uma linha de `progression_attempt` do desafio. As tentativas de uma pessoa somam todas as sessões dela no período.
- Retry é ter 2 ou mais tentativas no desafio. `retryRate` é `playersWithRetry / started`.
- Acerto de primeira é a tentativa `attempt = 1` mais antiga com `is_correct = true`. `firstTryRate` é `firstTryCorrect / attempted`.
- Só conta quem tem `progression_start` do desafio no período.

### Campos de cada lado

| Campo | Definição |
|---|---|
| `started` | Pessoas com `progression_start` do desafio |
| `attempted` | Pessoas da coorte com pelo menos uma tentativa |
| `firstTryCorrect` e `firstTryRate` | Pessoas que acertaram de primeira, e a fração sobre `attempted` |
| `playersWithRetry` e `retryRate` | Pessoas com 2 ou mais tentativas, e a fração sobre `started` |
| `distribution` | Pessoas de `attempted` com 1, 2, 3 ou 4 ou mais tentativas. `rate` é sobre `attempted`. Quem começou e não tentou fica fora |

`institution.players` e `overall.players` são as pessoas distintas de cada lado no período e na fase.

### Amostra mínima

- Lado `institution`: as regras de `/metrics`. Abaixo de 10 pessoas no recorte, todo desafio vem com `insufficient: true` e `started: null`. Um desafio com menos de 10 pessoas que começaram mantém só `started`.
- Lado `overall`: precisa de 10 pessoas no total e de 10 pessoas de fora da instituição. Sem a segunda trava, subtrair os números da própria instituição revelaria os de menos de 10 pessoas de outro lugar. A mesma regra vale por desafio, com quem o começou. Abaixo disso, `overall.players`, `started` e todos os números vêm `null`.
- Uma pessoa com eventos dentro e fora da instituição conta como da instituição.
- Um lado insuficiente não esconde o outro.

### Limitação conhecida

O Reparo de Verificação manda uma tentativa por trecho avaliado. Uma partida sem nenhum erro aparece com várias tentativas e conta como retry, nos dois lados e em `/metrics`. A correção é a [#410](https://github.com/bolder42/desconfia/issues/410). O painel avisa isso no card do desafio.

## Decisões tomadas

- **Funil de aprendizagem.** Cada desafio conta quem o concluiu. A entrada do funil é quem iniciou a fase, e a saída, quem a concluiu. Decisão da PO de 19/11/2026.
- **Tentativas.** Cada tentativa conta uma vez e pertence a uma pessoa. Uma pessoa pode ter várias tentativas, com resultados diferentes, inclusive ao jogar a fase de novo, e todas somam. Decisão da PO de 19/11/2026.
- **Fonte do tempo.** O épico pede não usar só a hora do cliente. A ingestão confere o `timestamp` contra o relógio do servidor, a data da última atualização vem do `createdAt` do servidor, e o período e as durações seguem com a hora do cliente, já limitada pela ingestão. Decisão de 19/11/2026.
- **Chefe e tokens.** A luta contra o chefe tem indicador próprio, fora da tabela e do funil. A tela mostra, por fase, a média de tokens coletados e quantas pessoas ligaram o terminal de Supervisão. O `F2-BOSS` do mapa de competências da [#267](https://github.com/bolder42/desconfia/issues/267) não é a luta: as competências dele são medidas por `F2-PROT` e `F2-SUP`. Decisão de 22/12/2026, registrada na [#462](https://github.com/bolder42/desconfia/issues/462).
- **Amostra pequena.** Abaixo de 10 jogadores o back não manda os números, em vez de só marcar `insufficient`. Decisão de 19/11/2026.
