# Recomendações de capacitação

> Como o back gera as recomendações de capacitação por competência do dashboard institucional. Task [#278](https://github.com/bolder42/desconfia/issues/278), épico [#267](https://github.com/bolder42/desconfia/issues/267). Os indicadores de entrada estão em [indicadores do dashboard](./indicadores-do-dashboard.md). Data de referência: 08/12/2026.

## Resumo

- `GET /api/v1/dashboard/metrics` devolve `recommendations`, uma recomendação por desafio de `challenges`, na mesma ordem.
- Cada desafio é uma competência. A recomendação sai de regras fixas sobre as taxas agregadas do desafio. Não usa IA generativa.
- As regras leem só `completionRate`, `firstTryRate` e `retryRate` do desafio. Nenhuma lê evento, jogador ou sessão.
- A lista segue a ordem do funil. Ela nunca é ordenada pelo nível, então não forma ranking entre competências nem entre grupos.
- Escopo com menos de 10 jogadores devolve `recommendations` vazio, como `challenges`.
- O código fica em `back/src/modules/dashboard/dashboard-recommendations.ts`. Limiar e texto mudam ali e neste documento, no mesmo PR.

## Limiares

Todas as taxas vão de 0 a 1.

| Constante | Valor | Uso |
|---|---|---|
| `completionPriority` | 0,70 | Conclusão abaixo disso é prioridade |
| `firstTryReinforce` | 0,50 | Acerto na primeira tentativa abaixo disso pede reforço |
| `retryReinforce` | 0,40 | Retry nesse valor ou acima pede reforço |
| `firstTryConsolidated` | 0,80 | Acerto na primeira tentativa nesse valor ou acima conta para consolidado |
| `retryConsolidated` | 0,20 | Retry abaixo disso conta para consolidado |

## Regras

O back avalia as regras nesta ordem. A primeira que casa define a recomendação.

| Regra | Nível | Condição | Indicadores citados |
|---|---|---|---|
| R0 | `insufficient` | O desafio tem `insufficient: true`, ou alguma das três taxas é `null` | Nenhum |
| R1 | `priority` | `completionRate < 0,70` | Conclusão |
| R2 | `reinforce` | `firstTryRate < 0,50` ou `retryRate >= 0,40` | Os que casaram, um ou dois |
| R3 | `consolidated` | `firstTryRate >= 0,80` e `retryRate < 0,20` | Acerto na primeira e retry |
| R4 | `monitor` | Nenhuma das anteriores | As três taxas |

- R0 cobre o desafio com menos de 10 pessoas que o iniciaram e o desafio sem nenhuma tentativa. Ele não recebe classificação. O texto diz que os dados são insuficientes.
- R1 vem antes de R2 porque quem não conclui o desafio não chega a mostrar o acerto.

## Resposta

| Campo | Conteúdo |
|---|---|
| `challengeId`, `step`, `phase` | O desafio, igual a `challenges` |
| `level` | `priority`, `reinforce`, `consolidated`, `monitor` ou `insufficient` |
| `rule` | A regra que casou, de `R0` a `R4` |
| `indicators` | Cada indicador da regra, com `key`, `value`, `comparison` e `threshold` |
| `reason` | O porquê em português, montado a partir de `indicators`. Exemplo: "Taxa de conclusão de 62%, abaixo do limiar de 70%." |
| `action` | A ação de T&D em português |

## Ações por competência

| `step` | Desafio | Foco | Ação prática |
|---|---|---|---|
| `prompt` | Reparo de Instrução | Prompt estruturado e ambiguidade | Oficina de escrita de instruções com objetivo, contexto, formato de saída e restrições, com reescrita de pedidos ambíguos |
| `grounding` | Reparo de Evidências | Evidências e seleção de contexto | Exercício de escolher as fontes e os trechos certos antes de pedir a resposta à IA |
| `verification` | Reparo de Verificação | Validação de respostas | Checklist de validação, com conferência de números, nomes e fontes contra o material original |
| `supervision` | Decisão de Supervisão | Supervisão humana | Estudo de casos sobre quando a decisão precisa de revisão humana |
| `context` | Reparo de Contexto | Seleção de contexto | Exercício de montar o contexto de um pedido só com os documentos que respondem à tarefa, sem cópias, dados antigos ou material de outro assunto |
| `ambiguity` | Reparo de Clareza | Clareza da instrução | Oficina de reescrita de instruções vagas, trocando cada expressão com mais de uma leitura por critério, prazo e responsável verificáveis |
| `protocol` | Reparo de Protocolo | Economia de tokens | Exercício de planejar uma tarefa em etapas dentro de um orçamento de tokens, com o modelo e o nível de detalhe que cada etapa pede |

O nível muda a abertura do texto:

| Nível | Abertura |
|---|---|
| `priority` | "Priorize uma ação de capacitação em {foco}." seguido da ação prática |
| `reinforce` | "Reforce {foco} com prática guiada." seguido da ação prática |
| `consolidated` | "O grupo já domina {foco}. Mantenha uma revisão curta nas próximas turmas." |
| `monitor` | "Sem ação específica agora. Acompanhe {foco} no próximo período." |
| `insufficient` | "Dados insuficientes para recomendar." |

## No dashboard

A seção "Recomendações de capacitação" fica depois do funil. Cada cartão mostra o desafio, o nível, a ação e a linha "Indicador:" com o `reason`. O cartão de R0 mostra só o aviso de dados insuficientes. O componente é `front/src/components/dashboard/RecommendationList.tsx`.

## Decisões em aberto

- **Texto e pertinência.** A PO precisa validar os textos das ações e os limiares desta página. Até lá, os valores são uma proposta.
- **Evolução pareada.** A issue pede usar a evolução entre pré e pós. A coleta e o pareamento são da [#276](https://github.com/bolder42/desconfia/issues/276), ainda aberta. Opções: entrar como regra nova quando a #276 fechar, ou só complementar o `reason` das regras atuais.
- **Escopo do MVP.** A issue está fora do MVP de 15/12 e depende da decisão da PO sobre pré, pós e recomendações.
