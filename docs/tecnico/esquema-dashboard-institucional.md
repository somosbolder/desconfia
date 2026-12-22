# Esquema do dashboard institucional

> Auditoria da base institucional do Guardião da Cultura e plano de reuso para o dashboard do DesconfIA. Task [#268](https://github.com/bolder42/desconfia/issues/268), épico [#267](https://github.com/bolder42/desconfia/issues/267), milestone Dashboard v1. Data de referência: 11/11/2026.

## Resumo

- O DesconfIA reaproveita do Guardião tudo o que serve à v1: auth, cadastro, termos, links, envio de eventos, ingestão, BFF e telas do dash.
- Uma peça só muda quando é incompatível com o épico ou traz risco. Cada mudança está na seção Tabela por módulo, com o motivo.
- O dashboard lê só do Postgres próprio. O PostHog não alimenta nenhum card.
- A maior adaptação é a tabela `game_event`. Ela ganha idempotência, sessão, versão de esquema e atribuição do link de convite.

## Base de origem

- Repositório `Labs-de-Games/gameplate`, branch `develop`, commit `e6a9165c` de 22/10/2026. Todo reuso parte desse commit.
- O DesconfIA saiu do gameplate em `8376df17`, de 23/09/2026. Há 2.561 commits entre os dois.
- Todo o institucional usado aqui entrou no gameplate depois do fork, pelo épico #738 de lá. O histórico do DesconfIA não tem essa versão.

## O que o Guardião já faz

O Guardião levou o dashboard do Postgres para o PostHog. Primeiro, um `GET /metrics` no Nest lia a tabela `game_event`. Depois, o épico #738 passou os cards para consultas HogQL no BFF do Next. O `EVENTS.md` do gameplate chama o pipeline Postgres de "dashboard interno legado, mantido como fallback".

Para o DesconfIA, isso significa duas coisas:

- A ingestão em Postgres existe e funciona, mas a tabela não tem o que o épico pede para métricas por instituição.
- As migrations de quiz e badge em `user_progress`, de maio de 2026, são do módulo de progressão. Elas não servem de ponto de partida para os eventos.

## O que a #116 removeu e volta

A #116 e os commits ao redor tiraram do DesconfIA a versão anterior do institucional. Dessa lista, volta só a infra. O código de produto vem do gameplate em `e6a9165c`.

| Removido | Commit no DesconfIA | Volta |
|---|---|---|
| `back/`, Postgres, rota `/api/v1/` no nginx, imagem do back no CD | `a1244dd`, pela #173 | Sim, a partir do gameplate |
| Alvos `db-*` do `Makefile` e variáveis do back no `.env.example` | `3046633`, `a1244dd` | Sim, a partir do gameplate |
| Páginas `(auth)` de magic link do jogador e `/institution/settings` | `0b5b91d` | Não. O gameplate substituiu por login com senha da instituição |
| AuthContext, client de API e refresh de token no front | `61cc562`, `555b076` | O client de API volta. O AuthContext não volta, porque o login agora é NextAuth |
| Persistência do jogo em modo auth | `6631594` | Não. A v1 não tem conta de jogador |

## Fluxo de ponta a ponta

```mermaid
flowchart TD
  subgraph Instituição
    direction LR
    A[Cadastro com senha] --> B[Confirma e-mail]
    B --> C[Onboarding: nome e slug]
    C --> D[Aceita os termos]
    D --> E[Cria link de convite do grupo]
  end
  E -->|"link com institution e group"| F
  subgraph Jogador
    direction LR
    F[Abre o link] --> G[Middleware grava cookies:<br/>id anônimo e first-touch]
    G --> H[Aceita o aviso de privacidade]
    H --> I[Joga]
  end
  I -->|"analytics, em AnalyticsSystem.ts"| J[POST /api/v1/events<br/>com fila de reenvio]
  J --> K[Nest valida consentimento,<br/>resolve o link de convite e grava]
  K --> L[(game_event)]
  L --> M[Nest calcula métricas<br/>filtradas por institutionSlug]
  M --> N[BFF /api/institution/dashboard/metrics<br/>repassa o token da sessão]
  N --> O[Dashboard /institution]
```

1. **Cadastro.** A instituição cria a conta com nome, e-mail e senha e confirma o e-mail. O back deriva o slug do nome. O aceite dos termos fica em `user_consent`.
2. **Link de convite.** A instituição cria um link de convite por grupo. O link leva o slug da instituição e o slug do grupo.
3. **Jogo.** Depois do aceite da medição, o Next grava o id anônimo e o back grava a origem do jogador no cookie `gp_invite`. A origem só é gravada uma vez e nunca muda. A seção Links de convite no jogo detalha o fluxo.
4. **Evento.** O jogo envia cada evento ao back com um `eventId` gerado no cliente. Se o envio falha, o evento entra numa fila local e é reenviado.
5. **Banco.** O back confere se o par instituição e grupo existe em `invite_link` e grava o evento com a atribuição. Um `eventId` repetido é ignorado.
6. **Dashboard.** O BFF repassa ao Nest o token da sessão autenticada e os filtros de período e grupo. O Nest tira a instituição do token. O cliente nunca escolhe o slug.

## Esquema da v1

```mermaid
erDiagram
  user ||--o{ user_consent : "aceita"
  user ||--o{ refresh_token : "tem"
  user ||--o{ magic_link_token : "recebe"
  user ||--o{ invite_link : "institutionSlug"
  invite_link ||--o{ game_event : "institutionSlug + groupSlug"

  user {
    uuid id PK
    varchar email UK
    varchar passwordHash
    enum role "institution na v1"
    varchar institutionSlug "chave de tenancy"
    varchar institutionName
    boolean isEmailVerified
    boolean isActive
    boolean isApproved "liberada pela Bolder, #382"
    timestamp lastLoginAt
  }
  user_consent {
    uuid id PK
    uuid userId FK
    enum type "institution_terms"
    varchar version
    timestamp acceptedAt
    timestamp revokedAt
  }
  magic_link_token {
    uuid id PK
    uuid userId FK
    enum type "verification, password_reset"
    varchar token
    timestamp expiresAt
    timestamp usedAt
  }
  refresh_token {
    uuid id PK
    uuid userId FK
    varchar token
    timestamp expiresAt
    timestamp revokedAt
  }
  invite_link {
    uuid id PK
    varchar institutionSlug "UK com groupSlug"
    varchar groupSlug "UK com institutionSlug"
    varchar groupName "nome digitado"
    timestamp createdAt
  }
  game_event {
    uuid id PK
    uuid eventId UK "novo"
    varchar userId "id anônimo do cookie"
    varchar sessionId "novo"
    varchar type "era enum"
    int schemaVersion "novo"
    varchar institutionSlug "novo, resolvido no back"
    varchar groupSlug "novo, resolvido no back"
    jsonb metadata
    timestamptz timestamp "hora do cliente"
    timestamp createdAt "hora do servidor"
  }
```

As tabelas vêm das migrations do gameplate, aplicadas na mesma ordem. As mudanças da v1 entram como migrations novas por cima delas.

### Mudanças em `game_event`

| Coluna | Mudança | Motivo |
|---|---|---|
| `eventId` | Nova, `uuid` com unique, gerada no cliente | O épico exige idempotência. O `id` atual nasce no servidor e não impede duplicata no reenvio |
| `sessionId` | Nova | O épico conta sessões. O Guardião usava o `$session_id` do PostHog, que sai do caminho |
| `type` | Deixa de ser enum do Postgres e vira `varchar` | Com enum, cada evento novo pede uma migration. O esquema precisa aceitar a Fase 2 sem migration |
| `schemaVersion` | Nova | O épico pede eventos versionados |
| `institutionSlug`, `groupSlug` | Novas, preenchidas pelo back | No Guardião, a atribuição vivia em propriedades do PostHog no navegador. Sem PostHog, ela precisa estar no banco |
| `userId` | Mantida, guarda o id anônimo do cookie `gp_distinct_id` | O fallback para `randomUUID()` sai, porque cada fallback cria um jogador fantasma e infla os jogadores únicos |
| índice | Novo, em `institutionSlug` e `timestamp` | Toda consulta do dash filtra por instituição e período |

`phase_id`, `challenge_id`, `attempt_number` e as demais propriedades específicas ficam em `metadata`, como no Guardião. Um índice de expressão entra se alguma consulta precisar.

### Nomes do épico e nomes do esquema

| Épico #267 | Esquema |
|---|---|
| `event_id` | `game_event.eventId` |
| `event_name` | `game_event.type` |
| `anonymous_player_id` | `game_event.userId` |
| `session_id` | `game_event.sessionId` |
| `invite_link_id` | `game_event.institutionSlug` + `game_event.groupSlug` |
| `institutions`, `institution_users` | `user` com `role = institution` |
| `invite_links` | `invite_link` |
| `game_events` | `game_event` |

### Link de convite e grupo

No produto, o nome é link de convite. Cada link tem um grupo, que pode ser uma turma, uma área ou um evento. Campanha e turma não aparecem no DesconfIA, nem na tela nem no código. O código do Guardião é renomeado ao ser copiado.

| Guardião | DesconfIA |
|---|---|
| Tabela `campaign_link` e entidade `CampaignLink` | Tabela `invite_link` e entidade `InviteLink` |
| Módulo `campaign-links` e rota `/campaign-links` | Módulo `invite-links` e rota `/invite-links` |
| Coluna `source` | Coluna `groupSlug` |
| Parâmetros `utm_institution` e `utm_source` no link | Parâmetros `institution` e `group` |
| `lib/edital/campaign.ts` | `inviteAttribution.ts` |
| `TurmaSelect` e filtro `?turma=` no dash | `GroupSelect` e filtro `?group=` |
| Textos "Campanhas e turmas" e "Nome da turma/grupo" | "Links de convite" e "Nome do grupo" |

A coluna se chama `groupSlug`, não `group`, porque `group` é palavra reservada no Postgres. A migration do Guardião que cria `campaign_link` é copiada como está, e uma migration nova renomeia a tabela e a coluna. O texto final da tela passa pela Ana.

### Tabelas que vêm junto e a v1 não usa

`badge`, `user_badge`, `user_progress`, `user_score` e `user_collectible` vêm com as migrations do gameplate. A v1 não tem conta de jogador, então nenhum módulo grava nelas. Ficam no banco sem uso até alguma task precisar delas ou decidir removê-las.

## Tabela por módulo

Caminhos relativos ao gameplate. O commit é o que criou a peça na `develop`.

| Peça | Caminho | Commit | Decisão | Ajuste e motivo |
|---|---|---|---|---|
| Infra do back | `back/Dockerfile`, `compose.*.yaml`, `nginx/`, `Makefile` | `d2973d65` | Reusar | Nomes do DesconfIA. Migrate no CD, porque migration que não roda sozinha já quebrou o cadastro no Guardião |
| Core do Nest | `back/src/core`: config, database, logger, health, email | `26608a25` | Reusar | Nenhum |
| Usuário e papel institution | `back/src/modules/users` | `f57f3acc`, `9f19b089` | Reusar | Nenhum. Uma conta por instituição atende a v1 |
| Login com senha, confirmação de e-mail e reset | `back/src/modules/auth`, password-auth | `c7d758d8`, `dfbd6e74`, `fed38b53` | Reusar | Precisa de SMTP em homologação e produção |
| Onboarding, termos e upsert | `auth/controllers/oauth-upsert.controller.ts`, `modules/consent` | `dc94e1c4`, `b3c5d98b` | Reusar | Texto dos termos do DesconfIA |
| NextAuth e middleware | `front/src/auth.ts`, `front/src/middleware.ts` | `31cac538` | Reusar | Login com Google entrou na v1 pela #341, aprovado na daily de 17/11. O back confere o ID token do Google em vez do token compartilhado do upsert |
| Telas de login, cadastro, confirmação e reset | `front/src/app/login`, `register`, `confirm-verification`, `reset-institution-password` | `5fe592ba`, `21de8109`, `ca28e2c4` | Reusar | Copy do DesconfIA |
| Links de convite | `back/src/modules/campaign-links`, `front/src/app/institution/links` | `a5ae1dbf`, `ff7b02fa` | Adaptar | Renomear, conforme a seção Link de convite e grupo. O back passa a recusar atribuição de link apagado |
| Id anônimo do jogador | `front/src/lib/edital/anonymousPlayer.ts` | `5890f13c` | Reusar | Nenhum |
| Atribuição first-touch | `front/src/lib/edital/campaign.ts` | `e8a131ec` | Adaptar | As regras ficam. O arquivo vira `inviteAttribution.ts`. A origem passa de propriedade do PostHog para cookie gravado no middleware, para chegar ao back em todo request, inclusive por `sendBeacon` |
| Aviso e gate de consentimento | `front/src/components/consent`, `back/src/shared/consent` | `aca52d65`, `e687e657` | Reusar | Texto do aviso do DesconfIA |
| Envio de eventos e fila | `front/src/lib/analyticsApi.ts`, `front/src/lib/gameEventsApi.ts` | `86ea32c0`, `3dd35fab` | Reusar | Enviar `eventId`, `sessionId` e `schemaVersion` |
| `AnalyticsSystem` | `front/src/game/systems/AnalyticsSystem.ts` | | Adaptar | O objeto `analytics` do DesconfIA chama `posthog.capture`. Passa a chamar `sendGameEvent`, como no Guardião |
| Ingestão | `back/src/modules/game` | `257d1b73` | Adaptar | Ignorar `eventId` repetido, resolver o link de convite, tirar o fallback de id aleatório |
| `game_event` | `back/src/modules/analytics/game-event.entity.ts` | `257d1b73` | Adaptar | Ver a seção Mudanças em `game_event` |
| Métricas no Nest | `back/src/modules/dashboard`, `analytics.service.ts` | `998d111f` | Adaptar | O módulo e a rota ficam. As consultas são novas, filtradas por `institutionSlug`, porque as atuais não têm tenant e adivinham a fase pelo texto do metadata |
| BFF do dash | `front/src/lib/edital/server`, `front/src/app/api/edital` | `467f5d34`, `9b408da4` | Adaptar | Virou uma rota só, `front/src/app/api/institution/dashboard/metrics`, que repassa o token e os filtros ao Nest. O escopo sai do token no back, então `resolveScope`, `routeGuard` e o cache não vieram. O período é calculado no navegador, em `lib/dashboard/useFilterBarProps.ts` |
| Consultas HogQL | `lib/edital/server/hogql.ts`, `queries.ts` | `a086a5ca` | Substituir | Viram chamadas ao Nest. O dashboard não lê o PostHog |
| Layout e componentes do dash | `front/src/app/institution`, `front/src/components/dashboard` | `b6286344` | Reusar | Tema e marca do DesconfIA. Cards remapeados para o contrato do épico. `TurmaSelect` virou `GroupSelect`, com as opções vindas da resposta das métricas |
| Funil, relatório e CSV | `app/institution/funnel`, `report`, `CsvExportButton.tsx` | `0ae6fbaa`, `a9269e10` | Reusar na v2 | O funil da v1 é uma seção do resumo em `/institution`. A página própria, o relatório e o CSV ficam fora da v1 por escopo, não por risco |
| Progressão, score, badges, colecionáveis | `back/src/modules/progression`, `scoring`, `badges` | `bc48ea0b` | Fora | A v1 não tem conta de jogador |
| Admin | `back/src/modules/admin` | `26608a25` | Fora | Sem uso na v1 |
| Módulo PostHog do back | `back/src/modules/posthog` | `bf688c62` | Fora | O dashboard não usa o PostHog |
| Dashboard público | `front/src/app/public-dashboard` | `7c214f75` | Fora | O épico proíbe dashboard público |

### Mudança no front do DesconfIA

Depois do [#264](https://github.com/bolder42/desconfia/pull/264), os eventos do jogo saem de um lugar só: o objeto `analytics`, em `front/src/game/systems/AnalyticsSystem.ts`. Ele tem cinco métodos: `start`, `attempt`, `complete`, `clueOpen` e `supervisionSubmit`. A troca para o back acontece nesses cinco métodos.

O PostHog preenchia sozinho a hora, a sessão e o jogador de cada evento. No envio ao back, o front passa a mandar `eventId`, `sessionId` e `schemaVersion`. O jogador sai do cookie `gp_distinct_id`.

As outras chamadas ao PostHog são de diagnóstico e não alimentam o dash. Ficam como estão:

- `posthog.captureException` em `front/src/app/error.tsx`, `front/src/app/global-error.tsx` e `front/src/components/PhaserGame.tsx`
- o `$pageview` em `front/src/components/PostHogPageView.tsx`

## Links de convite no jogo

A [#272](https://github.com/bolder42/desconfia/issues/272) criou o módulo `back/src/modules/invite-links`.

- `GET`, `POST` e `DELETE /api/v1/invite-links` pedem o token da instituição. O slug da instituição sai do token. O corpo do `POST` leva só `groupName`, até 64 caracteres, e o back deriva o `groupSlug` com as mesmas regras do slug da instituição. Um slug repetido na mesma instituição responde `409 group_exists`. Um link de outra instituição responde 404.
- O `groupSlug` tem no máximo 64 caracteres, o mesmo limite do filtro `group` de `GET /api/v1/dashboard/metrics`. O back corta o slug em 64 e tira o hífen do fim. Um nome acima de 64 caracteres responde `400`. Um nome sem letra ou número ASCII, como só emoji ou só símbolos, responde `400 invalid_group_name`.
- O slug da instituição vem de um nome de até 100 caracteres e pode passar de 64. Com o sufixo de colisão, chega a 105. O `claim` e o front aceitam até 128, o limite do `gp_invite`.
- O painel em `/institution/links` cria, lista, copia e apaga os links. O link do jogo é `/game?institution=<slug>&group=<grupo>`.
- O link abre o jogo antes da escolha no banner. O front guarda o par no `localStorage`, em `front/src/lib/inviteAttribution.ts`, e mantém o primeiro par se outro link chegar antes do aceite.
- O front manda o par a `POST /api/v1/invite-links/claim` ao abrir o jogo e a cada evento de consentimento do `vanilla-cookieconsent`. A rota é pública e limitada a 30 chamadas por minuto por IP.
- O back só grava `gp_invite` com o aceite de `measurement` no `cc_cookie`, com o par cadastrado em `invite_link` e sem um `gp_invite` válido no pedido. O cookie é `HttpOnly`, `SameSite=Lax` e vale 400 dias, como o `gp_distinct_id`.
- A resposta diz o que aconteceu: `set`, `kept`, `unknown_link` ou `no_consent`. Com `no_consent`, o front guarda o par até o aceite. Com as outras três, o front esquece o par.
- Apagar um link não apaga eventos. O evento novo de quem tem o cookie desse link fica sem instituição, porque o `/events` confere o par em `invite_link` a cada evento.

## Ingestão de eventos

A [#312](https://github.com/bolder42/desconfia/issues/312) criou a rota em `back/src/modules/events`. O schema zod em `game-event-body.schema.ts` é a fonte do contrato.

- `POST /api/v1/events` é pública e recebe um evento por requisição.
- O corpo tem `eventId` e `sessionId` em uuid v4, `type`, `schemaVersion` igual a 1, `contentVersion`, `timestamp` em ISO 8601 e `metadata`.
- O `metadata` de cada tipo aceita só as propriedades de `front/src/game/types/AnalyticsTypes.ts`. Chave fora da lista e texto livre respondem 400. `clue_id`, `decision`, `rating` e `laser_id` são ids no formato `^[a-z0-9_-]{1,64}$`. `choice_ids`, do `progression_attempt`, é uma lista de até 32 ids nesse formato, cada um sozinho ou como `destino:opção`.
- O evento novo e o repetido respondem `202 { "accepted": true }`. O back grava com `ON CONFLICT ("eventId") DO NOTHING`.
- `userId` vem do cookie `gp_distinct_id`. Sem o cookie, ou com um valor que não é uuid, o back responde `400` e não grava o evento.
- `institutionSlug` e `groupSlug` vêm do cookie `gp_invite`, que o back grava quando o jogador abre um link de convite, na [#272](https://github.com/bolder42/desconfia/issues/272). O valor leva o par e um HMAC-SHA256 dele, com a chave `INVITE_COOKIE_SECRET`, no formato `v1.<par em base64url>.<assinatura>`. O código fica em `back/src/modules/events/invite-cookie.ts`. Um cookie sem assinatura válida conta como ausente, então ninguém manda evento para o painel de outra instituição adivinhando os slugs. O par também só vale se existir em `invite_link`. Senão, os dois ficam nulos. O corpo nunca traz instituição nem grupo.
- O `timestamp` do cliente só é aceito entre 7 dias atrás e 5 minutos à frente do relógio do servidor. Fora disso, `400 timestamp_out_of_range`. Sete dias é o tempo que a fila do front guarda um evento.
- O limite de taxa conta por IP e por `sessionId`. O padrão é 120 eventos por minuto por IP e 60 por sessão. Acima disso, a resposta é 429. As variáveis estão em [Eventos do jogo](./ambiente-local.md#eventos-do-jogo).
- Sem o aceite da categoria `measurement` no cookie `cc_cookie` do banner, o back responde `202 { "accepted": false }` e não grava. O front já segura esses eventos. Isso pega uma aba antiga ou um script.

## Divergências com a spike #235

| Tema | Spike, frente 2 | Este plano |
|---|---|---|
| Fonte do dash | PostHog via HogQL, como no Guardião | Postgres próprio. As consultas HogQL não são portadas |
| Ordem | Épico do jogador antes do institucional | Sem conta de jogador. O institucional vem primeiro |
| Instituição | `User` com role institution | Igual |
| Atribuição | UTM first-touch no PostHog | Mesmas regras, guardadas em cookie e resolvidas no back |
| Login da instituição | E-mail e senha, Google fora | E-mail e senha, e Google desde a #341 |
| Reset de senha | Incluído | Incluído, junto com a confirmação de e-mail |
| Esforço | Mais 1,5 a 2 sprints depois do épico do jogador | Precisa ser refeito, como o épico já registra |

## Divergências com o épico #267

| Épico | Este plano | Por quê |
|---|---|---|
| Confirmação de e-mail e reset fora do MVP | Os dois entram | O código existe e o custo é o SMTP, que o reset já exige |
| Link com identificador não previsível | Link com slug da instituição e do grupo, como no Guardião | Quem tem o link já consegue enviar eventos falsos, então um token não fecha esse risco. Ver a seção Decisões tomadas |
| `institutions` e `institution_users` | `user` com role institution | Uma conta por instituição atende a v1 |

## Limites da identidade do jogador

- O jogador é identificado pelo cookie `gp_distinct_id`, gravado pelo servidor com validade de cerca de 400 dias.
- Outro aparelho, outro navegador ou um cookie apagado contam como outro jogador.
- Na v1, isso só afeta a contagem de jogadores únicos.
- Na v2, o pareamento pré e pós depende do mesmo aparelho. A #275 e a #276 precisam levar isso em conta.

## Decisões tomadas

1. **Link de convite.** O formato do Guardião fica, com parâmetros renomeados: `?institution=<slug>&group=<grupo>`. A proteção contra eventos falsos é validar o par instituição e grupo em `invite_link` e limitar a taxa no `/events`.
2. **Aviso de privacidade.** O gate do Guardião fica como está. O jogo só começa depois da resposta, e sem aceite nenhum evento é gravado. O texto do DesconfIA precisa da aprovação da Ana.
3. **SMTP.** Confirmação de e-mail e reset usam o Gmail com senha de app, pela conta `producao@somosbolder.com.br` do Google Workspace da Bolder. A troca no Coolify é manual e ainda está pendente. Até lá, o envio sai de `no-reply@somosbolder.com`. A configuração está em [Envio de e-mail](./stack.md#envio-de-e-mail).
4. **Conta do DesconfIA.** Todas as contas e e-mails do DesconfIA são @somosbolder. A conta `producao@somosbolder.com.br` é a do SMTP, do projeto do Google Cloud e do cliente OAuth do login com Google. A troca no Google Cloud é manual e ainda está pendente. Nos termos, quem oferece e responde pelo jogo continua sendo o Instituto 42 Rio. Detalhes em [Conta do DesconfIA](./stack.md#conta-do-desconfia).

## Decisões em aberto

1. **PostHog no front.** A daily de 11/11 discutiu abandonar o PostHog. Este plano não depende disso.
   - Manter o PostHog só para diagnóstico interno.
   - Remover o PostHog numa task separada.

## Próximos passos

| Task | O que leva deste documento |
|---|---|
| [#269](https://github.com/bolder42/desconfia/issues/269) | Infra e core do Nest a partir de `e6a9165c` |
| [#311](https://github.com/bolder42/desconfia/issues/311) | Migrate no CD de homologação e produção |
| [#270](https://github.com/bolder42/desconfia/issues/270) | Migrations do gameplate e as novas de `game_event` |
| [#271](https://github.com/bolder42/desconfia/issues/271) | Auth, telas, onboarding e termos |
| [#272](https://github.com/bolder42/desconfia/issues/272) | Links, cookies de first-touch e atribuição no back |
| [#312](https://github.com/bolder42/desconfia/issues/312) | `eventId` idempotente e ingestão adaptada |
| [#273](https://github.com/bolder42/desconfia/issues/273) | Troca de `posthog.capture` por `sendGameEvent` nos cinco métodos do `analytics` |
| [#274](https://github.com/bolder42/desconfia/issues/274) e [#277](https://github.com/bolder42/desconfia/issues/277) | Métricas no Nest, BFF e cards |

## Fontes

- gameplate em `e6a9165c`: `EVENTS.md`, `back/src`, `front/src`
- [Spike #235](https://github.com/bolder42/desconfia/issues/235) e o [documento da frente 2](https://docs.google.com/document/d/1H7BXqZX_bKwlIoBDjSDNuBtnBPSmYKByNAOk-0aBtkA/edit)
- [Épico #267](https://github.com/bolder42/desconfia/issues/267) e [#116](https://github.com/bolder42/desconfia/issues/116)
- Refinamento de 10/11/2026 com o tech lead
