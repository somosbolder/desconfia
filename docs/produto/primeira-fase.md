# Primeira fase: briefing e resultado de aprendizagem

> Espelha o [briefing da Task #27](https://docs.google.com/document/d/1dgNVwZKFQ3cracwCmJlx9WkzkXxsVKlCCaiO8MiolyE/edit), de 21/09/2026. O Drive é a fonte oficial; em caso de divergência, ele prevalece até este arquivo ser atualizado. Épico: [#52](https://github.com/bolder42/desconfia/issues/52).
>
> **Nome:** o jogo se chama DesconfIA. O original no Drive ainda usa o nome ISS, e este espelho mantém o texto dele.
>
> **Status na origem:** pronto para aprovação de produto (Ana), com riscos não testados registrados.
>
> **Atualização de 25/09:** a [narrativa da Marli](../design/narrativa.md) substituiu a persona Rafael e o cenário "Quality Gate" de comunicação executiva descritos abaixo. Continuam valendo o resultado de aprendizagem, a rubrica e o escopo. O fluxo do jogador desta página é do cenário antigo e será refeito na [#43](https://github.com/bolder42/desconfia/issues/43). A seção [Instrumentação](#instrumentação) foi refeita na [#35](https://github.com/bolder42/desconfia/issues/35) e descreve os eventos que o jogo envia hoje.
>
> Este briefing é mais recente que o [PRD de escopo](./prd-escopo.md) e prevalece onde os dois divergem: **uma fase só** (não 2 ou 3), **sem login obrigatório** e **sem leaderboard** no MVP.

## Decisão

Entregar uma fase curta e roteirizada, chamada por enquanto de **"Quality Gate: revise antes de entregar"**. O jogador recebe uma solicitação de trabalho, decide o que delegar à IA, avalia uma resposta com falhas plantadas, justifica a decisão e corrige o caminho antes da entrega.

- **Persona:** Rafael, que já usa IA no trabalho mas não tem método confiável (ver [discovery](../discovery.md)).
- **Situação:** preparar uma comunicação executiva de atualização de projeto a partir de um pacote fechado de fatos, prazos e restrições.
- **Mecanismo central:** as pistas/evidências do Guardião da Cultura viram sinais de baixa confiabilidade na resposta da IA.
- **Implementação:** respostas pré-roteirizadas, sem IA gerativa ao vivo.
- **Resultado para o usuário:** reconhecer quando a resposta da IA não está pronta para virar entrega e saber o que fazer em seguida.

## Resultado de aprendizagem

Diante de uma solicitação, um pacote de fontes e uma resposta de IA, o jogador consegue delimitar a tarefa, achar as falhas relevantes, decidir se a resposta pode ser usada e justificar a decisão com evidências.

A fase é concluída com **pelo menos 80% da rubrica**, com no máximo uma nova tentativa depois do feedback:

| Dimensão | Evidência de desempenho | Peso |
|---|---|---|
| Adequação da tarefa | Classifica se a demanda é candidata a IA e o que continua humano | 20% |
| Brief da tarefa | Registra 3 de 4 elementos: objetivo, contexto/fontes, restrições, critérios de qualidade | 25% |
| Avaliação da resposta | Encontra 2 de 3 falhas plantadas, incluindo qualquer falha crítica | 35% |
| Decisão e justificativa | Escolhe aceitar, revisar ou rejeitar e cita evidência compatível | 20% |

O feedback explica o erro, mostra o sinal que dava para ter observado e permite nova tentativa. A conclusão registra o método de verificação usado, não só o acerto.

## Fluxo do jogador

| # | Etapa | Experiência | Conteúdo mínimo |
|---|---|---|---|
| 1 | Entrada | Recebe o pedido: transformar fatos de projeto em comunicação executiva curta, sem inventar | Objetivo, público, prazo e pacote de fontes visíveis |
| 2 | Delimitação | Escolhe o que pode ser delegado e monta o brief | Objetivo, público, fontes permitidas, restrições, critério de qualidade |
| 3 | Resposta da IA | Abre uma resposta plausível com três problemas | Dado inventado, prazo divergente, afirmação sem apoio no material |
| 4 | Investigação | Compara cada trecho com as fontes e coleta sinais como pistas | Trecho suspeito, fonte correspondente, tipo de falha |
| 5 | Decisão | Justifica aceitar, revisar ou rejeitar | Evidência e ação segura |
| 6 | Feedback | Vê a resposta recomendada e o porquê | Explicação pedagógica, nova tentativa |
| 7 | Conclusão | A fase registra o progresso e entrega um método reutilizável | Checklist "delegar, delimitar, verificar, decidir" |

## Escopo

**Entra:**

- Uma fase completa: introdução, desafio, decisão, feedback, nova tentativa e conclusão.
- Um cenário de trabalho, um pacote fechado de fontes e respostas roteirizadas.
- Três categorias de falha: invenção, divergência e ausência de evidência.
- Reuso de navegação, pistas, overlays, quiz/validação, feedback e progressão da Rouanet.
- Instrumentação mínima dos passos críticos (abaixo).
- Conteúdo próprio do ISS em linguagem de contexto corporativo.

**Não entra:**

- IA gerativa ao vivo, agente, plugin de navegador ou consumo de tokens.
- Entrada livre de dados reais da empresa ou de dados pessoais.
- Múltiplas fases, múltiplas profissões ou cobertura completa de letramento em IA.
- Dashboard de RH/T&D, automação de workflow, biblioteca de prompts ou fluxos.
- Login obrigatório, leaderboard e personalização avançada.
- Reescrita da engine ou mudança da arquitetura core do jogo.

## Instrumentação

> Refeita na [#35](https://github.com/bolder42/desconfia/issues/35), em 05/11/2026. Não vem do briefing da #27.

Cada evento do jogo vai para a API do DesconfIA, que alimenta o dashboard institucional. O envio à API veio na [#273](https://github.com/bolder42/desconfia/issues/273). Os eventos anteriores à [#304](https://github.com/bolder42/desconfia/issues/304) também vão para o PostHog, que fica para diagnóstico técnico. Desde 16/12/2026, os eventos novos vão só para a API: `token_spend` e a progressão com `step = boss`. O código fica em `front/src/game/systems/AnalyticsSystem.ts`, que é o único lugar que envia eventos do jogo.

### Envio à API

O front manda cada evento em `POST /api/v1/events`, na mesma origem. O nginx encaminha `/api/v1/` para o back, e o cookie `gp_distinct_id` vai junto. O corpo de cada evento leva:

| Campo | Conteúdo |
|---|---|
| `eventId` | uuid v4 gerado no navegador, um por evento |
| `sessionId` | uuid v4 da sessão de jogo, guardado no `sessionStorage`. Recarregar a página mantém a sessão, e uma aba nova começa outra |
| `type` | O nome do evento, como na tabela abaixo |
| `schemaVersion` | `1` |
| `contentVersion` | Versão única do conteúdo do jogo, igual em todas as fases, na constante `CONTENT_VERSION` de `AnalyticsSystem.ts`. Ela muda quando o conteúdo de qualquer fase muda. Hoje é `2026.12` |
| `timestamp` | Hora do navegador, em ISO 8601 |
| `metadata` | As propriedades do evento. Num evento que também vai ao PostHog, são as mesmas, menos `choice_ids`, que vai só à API |

Na API, `clue_id`, `decision`, `rating`, `laser_id` e `token_id` só aceitam id em minúsculas, sem acento e sem espaço. O front converte antes de enviar: `HS_1_P` vira `hs_1_p` e `ótimo` vira `otimo`. Cada item de `choice_ids` segue o mesmo formato, com um `:` opcional entre o destino e a opção. A lista leva até 32 itens. Um `duration_ms` acima de um dia sai do evento, porque a API recusa. O PostHog recebe os valores originais.

O evento entra numa fila no `localStorage` antes da primeira tentativa. A fila fica em `front/src/lib/gameEventsApi.ts`:

- Uma resposta `2xx` tira o evento da fila. Um `4xx` também tira, menos o `429`, porque o mesmo corpo vai falhar de novo
- Falha de rede, `5xx` e `429` deixam o evento na fila. A nova tentativa espera 2 segundos e dobra a cada falha, até 5 minutos
- A nova tentativa manda o mesmo corpo, com o mesmo `eventId`. O back ignora um `eventId` que já tem, então um evento reenviado conta uma vez só
- A fila guarda até 200 eventos e descarta os mais antigos. Um evento com mais de 7 dias ou com 20 falhas sai da fila
- A fila é enviada ao carregar o jogo, quando a rede volta e no `pagehide`, com `sendBeacon`

O início e a conclusão da fase, com `step = level`, saem uma vez por sessão de jogo, para a API e para o PostHog.

O proxy do Next, que até o Next 15 se chamava middleware, fica em `front/src/proxy.ts`. Ele grava o cookie `gp_distinct_id` depois que a pessoa aceita a medição do treinamento no banner de cookies. É um uuid v4, `HttpOnly`, `SameSite=Lax`, com validade de 400 dias. O back usa esse id como jogador anônimo.

### Consentimento

O banner de cookies usa o `vanilla-cookieconsent` e aparece antes do jogo, em `front/src/components/ConsentBanner.tsx`. Ele aparece só em `/game`, que também é a rota do link de convite, e em `/privacidade`. O painel da instituição, o login, o cadastro e as outras telas da instituição não mostram o banner. A escolha fica no cookie `cc_cookie` por 182 dias e pode mudar em `/privacidade`.

| Categoria | Id | O que libera |
|---|---|---|
| Necessários | `necessary` | Progresso do jogo no navegador e a própria escolha. Sempre ligada |
| Medição do treinamento | `measurement` | O cookie `gp_distinct_id` e o envio dos eventos à API |
| Diagnóstico técnico | `analytics` | PostHog, com eventos, autocapture e replay |

- Sem `measurement`, nenhum evento entra na fila nem vai à API, e o back descarta um evento que chegue sem esse aceite. Retirar o aceite esvazia a fila e apaga o `gp_distinct_id` por `DELETE /api/player`
- Sem `analytics`, o PostHog inicia com a captura desligada e guarda o id só na memória
- O texto de `/privacidade` ainda precisa da revisão da PO

### O que o PostHog registra sozinho

| Recurso | O que mostra |
|---|---|
| Session replay | A partida inteira: os painéis em React e o canvas do Phaser, a 15 quadros por segundo. Os campos de texto ficam mascarados |
| Autocapture | Os cliques nos painéis em React, como evento `$autocapture`. Não enxerga o canvas |
| Sessão e page view | Início, duração e fim da sessão, sem evento nosso |
| Error Tracking | Erros de JS não tratados e falhas ao carregar o jogo, como `$exception` |
| Web vitals | Tempo de carregamento da página |

### Eventos do jogo

Os nomes seguem o padrão `objeto_ação` do PostHog, em snake_case e com o verbo no presente. O que varia vai numa propriedade, nunca no nome. A progressão segue o modelo de jogos: cada etapa tem um início, tentativas e uma conclusão.

| Evento | Quando dispara | Propriedades |
|---|---|---|
| `progression_start` | Uma etapa começa. O nível começa ao carregar o mapa do Arquivo Interno. O puzzle do andar começa na primeira conversa com a Maria ou na primeira tentativa. O reparo começa na primeira vez que o terminal abre. A luta contra o chefe começa quando ele termina de aparecer | `level_id`, `step`, `floor` |
| `progression_attempt` | Cada tentativa no puzzle do andar ou cada validação no reparo. No chefe, a tentativa começa quando ele aparece e o evento sai no fim dela: com `is_correct` verdadeiro na derrota do chefe, ou falso quando o tempo da fase acaba ou a cena fecha no meio da luta. O `attempt` do chefe conta as lutas da fase na sessão de jogo | `level_id`, `step`, `floor`, `attempt`, `is_correct`, `wrong_item_count` (só reparo), `choice_ids` (só API, menos no chefe) |
| `progression_complete` | Uma etapa termina. O nível termina quando as quatro missões acabam. A luta contra o chefe termina quando ele some depois do último acerto | `level_id`, `step`, `floor`, `attempt_count`, `error_count`, `duration_ms`. No nível, também `score`, `stars` e `rating`. No chefe, `attempt_count` e o `duration_ms` da luta vencida |
| `clue_open` | Cada conversa com a Maria num andar | `level_id`, `floor`, `clue_id`, `open_count` |
| `supervision_submit` | Cada decisão no reparo do andar 4 | `level_id`, `floor`, `decision`, `is_correct`, `error_count` |
| `token_collect` | Cada token de IA que a Marli coleta no mapa | `level_id`, `floor`, `token_id`, `balance` |
| `token_spend` | Cada vez que a Sof-IA gasta tokens de IA para ligar um terminal. Só vai para a API | `level_id`, `floor`, `cost`, `spent`, `balance` |
| `laser_hit` | Cada vez que um laser acerta a Marli e ela renasce | `level_id`, `floor`, `laser_id`, `hit_count` |

### Propriedades

| Propriedade | Valores |
|---|---|
| `level_id` | `level_01` na Fase 1. O escritório não é etapa e não envia progressão |
| `step` | `level`, `puzzle`, `prompt`, `grounding`, `verification` ou `supervision`. Os terminais da Fase 2 enviam `context`, `ambiguity` ou `protocol`. A luta contra o chefe envia `boss` e só vai para a API |
| `floor` | 1 a 4. Não existe quando `step` é `level` |
| `attempt` | Número da tentativa naquela etapa, a partir de 1 |
| `attempt_count`, `error_count` | Total de tentativas e de erros na etapa. No nível, `error_count` soma os erros dos puzzles e dos reparos |
| `choice_ids` | Ids das opções escolhidas na tentativa, nunca o texto. No andar, os nomes no Tiled dos interruptores, do carregador ou do chip. No reparo, `destino:opção`, como `contexto:b2`. Na supervisão, a decisão |
| `duration_ms` | Tempo da etapa, do `progression_start` ao `progression_complete` |
| `decision` | Id da opção escolhida, nunca texto livre |
| `token_id` | Nome do token no Tiled, como `T_1`. Sem nome, o id do objeto no Tiled |
| `balance` | Tokens de IA que a Marli tem depois da coleta, contando o novo, ou depois do gasto |
| `cost`, `spent` | Tokens que o terminal custa e tokens que a Sof-IA gastou. O gasto nunca passa do saldo |
| `score`, `stars` | Pontos da fase em quartos de estrela e o total em estrelas. O total pode ter fração, como 4,75 |
| `laser_id` | Nome do laser no Tiled, como `LZ_1`. Sem nome, o id do objeto no Tiled |
| `hit_count` | Acertos de laser na fase até ali, contando o novo |
| `environment` | `development`, `staging` ou `production`. O PostHog põe em todo evento |

Nenhum evento leva texto digitado pelo jogador, nome ou e-mail. No PostHog, a pessoa é identificada pelo id pseudônimo de `/game?participante=P03` ou por um id anônimo. Na API, pelo id anônimo do cookie `gp_distinct_id`.

### Critério de sucesso da fase

A conclusão e a aprendizagem são medidas em separado.

- **Conclusão:** a pessoa chega ao `progression_complete` com `step = level`. O funil vai do `progression_start` do nível ao `progression_complete` do nível, passando pelo `progression_complete` de cada andar.
- **Indício de aprendizagem:** tentativas e erros por reparo, e se a decisão do `supervision_submit` está certa. Esses números mostram onde a pessoa travou, mas não provam que ela aprendeu. A aprendizagem é medida no teste de compreensão da [#110](https://github.com/bolder42/desconfia/issues/110), não nos eventos.

### Como achar uma sessão no replay

Filtre as gravações pelo evento e pela propriedade. Exemplos:

- `progression_attempt` com `step = supervision` e `is_correct = false`: quem errou a decisão do andar 4
- `progression_start` com `step = level` sem `progression_complete` com `step = level`: quem desistiu no meio da fase
- `clue_open` com `open_count` maior que 3: quem pediu muita ajuda à Maria

## Decisões e hipóteses

| Tipo | Registro |
|---|---|
| Decisão | Reutilizar a base técnica do Guardião da Cultura e entregar uma fase completa |
| Decisão | Priorizar o profissional que aplica IA como usuário final |
| Decisão | Conteúdo roteirizado no MVP; IA ao vivo não é necessária para validar aprendizagem |
| Recomendação | Comunicação executiva de projeto como primeiro cenário |
| Recomendação | Rubrica de 80% com uma nova tentativa após feedback |
| Hipótese | O jogador transfere o método para tarefas reais |
| Hipótese | Três tipos de falha bastam para ensinar o quality gate inicial |
| Hipótese | A camada jogável aumenta o engajamento sem esconder o objetivo pedagógico |
| Hipótese | O cenário é reconhecido como relevante por profissionais de áreas diferentes |

## Riscos

| Risco | Mitigação | Owner |
|---|---|---|
| Divertido, mas sem transferência para o trabalho | Teste antes/depois com tarefa equivalente | Produto |
| Resposta roteirizada parecer artificial | Fontes e erros plausíveis, revisados com o público-alvo | Conteúdo |
| Mecânica demais diluir a aprendizagem | Uma decisão central; cortar interações sem função pedagógica | Produto + UX |
| Jogador acertar no chute | Exigir justificativa e evidência | Produto |
| Conteúdo incorreto ensinar prática errada | Revisão por duas pessoas e versionamento do banco de casos | Conteúdo |
| Coleta excessiva de dados | Eventos sem texto livre nem conteúdo corporativo | Tecnologia |

## Pronto para seguir quando

- Ana aprovar cenário, resultado de aprendizagem, rubrica e limites de escopo.
- O fluxo/storyboard da #29 reproduzir as sete etapas acima.
- A narrativa e os feedbacks da #30 cobrirem as três falhas e a justificativa.
- O mapeamento técnico da #28 confirmar os pontos de extensão necessários.
- O backlog tiver critério de aceite para erro, feedback, nova tentativa e conclusão.
