# Dicionário de dados

> Tabelas do Postgres do back para o dashboard institucional. Task [#270](https://github.com/bolder42/desconfia/issues/270), épico [#267](https://github.com/bolder42/desconfia/issues/267). O plano está em [esquema-dashboard-institucional.md](./esquema-dashboard-institucional.md). Data de referência: 16/11/2026.

## Resumo

- O esquema nasce das 26 migrations do gameplate em `e6a9165c`, copiadas sem mudança e aplicadas na mesma ordem. Quatro migrations novas por cima delas levam o banco ao esquema da v1. Todas ficam em `back/src/core/database/migrations/`.
- A v1 usa seis tabelas: `user`, `user_consent`, `magic_link_token`, `refresh_token`, `invite_link` e `game_event`.
- As tabelas de progressão do gameplate continuam no banco sem uso. A v1 não tem conta de jogador, então nenhuma entidade as mapeia e nenhum módulo grava nelas.
- Pelo mesmo motivo, `user` perde as colunas de perfil do jogador do gameplate: `nickname`, `firstName`, `lastName` e `dateOfBirth`.
- As entidades ficam em `back/src/modules/`, nos mesmos caminhos do gameplate. A exceção é o link de convite, em `invite-links`. O `data-source.ts` registra todas.
- A coluna Origem diz quem grava o valor. "Banco" é o valor padrão do Postgres. "Back" é o Nest. "Cliente" é o jogo no navegador.

## Migrations da v1

| Migration | O que faz |
|---|---|
| `1794870000000-RenameCampaignLinkToInviteLink` | Renomeia a tabela de links do gameplate para `invite_link` e a coluna `source` para `groupSlug`, junto com a chave primária, o unique e o índice |
| `1794870000001-RemovePlayerProfileFromUser` | Tira de `user` as colunas de perfil do jogador e muda o papel padrão para `institution` |
| `1794870000002-LinkInviteLinkToInstitution` | Cria o unique em `user.institutionSlug` e a chave estrangeira de `invite_link.institutionSlug` para ele. Tira o índice simples em `invite_link.institutionSlug`, que o unique do par já cobre |
| `1794870000003-AdaptGameEventForDashboard` | Adapta `game_event`, conforme a seção Mudanças em `game_event` do plano |
| `1794870000004-AddGroupNameToInviteLink` | Cria `invite_link.groupName`, o nome do grupo digitado pela instituição. Um link anterior recebe o próprio `groupSlug` como nome |

As colunas novas de `game_event` são obrigatórias e não têm valor padrão. A migration roda com a tabela vazia, porque o back do DesconfIA começa com o banco vazio.

## Nomes do épico e tabelas

O épico pede instituições, usuários institucionais, links de convite, jogadores anônimos, sessões e eventos. Jogador anônimo e sessão não têm tabela própria. Eles são colunas de `game_event`, como define o plano.

| Épico #267 | Esquema |
|---|---|
| `institutions`, `institution_users` | `user` com `role` igual a `institution` |
| `invite_links` | `invite_link` |
| `anonymous_player_id` | `game_event.userId` |
| `session_id` | `game_event.sessionId` |
| `event_id` | `game_event.eventId` |
| `event_name` | `game_event.type` |
| `invite_link_id` | `game_event.institutionSlug` e `game_event.groupSlug`, copiados do link |
| `game_events` | `game_event` |

## Relações

```mermaid
erDiagram
  user ||--o{ user_consent : "userId, cascade"
  user ||--o{ refresh_token : "userId, cascade"
  user ||--o{ magic_link_token : "userId, cascade"
  user ||--o{ invite_link : "institutionSlug, cascade"
  invite_link ||--o{ game_event : "institutionSlug + groupSlug, sem FK"
```

- `user_consent`, `refresh_token` e `magic_link_token` têm chave estrangeira para `user`. Apagar a conta apaga essas linhas.
- `invite_link.institutionSlug` tem chave estrangeira para `user.institutionSlug`, que é unique. Apagar a conta apaga os links da instituição.
- Trocar o slug de uma conta que tem links é bloqueado. Assim, links e eventos antigos nunca divergem no slug.
- `game_event` guarda `institutionSlug` e `groupSlug` copiados do link, sem chave estrangeira. O back confere o par em `invite_link` antes de gravar. O dashboard filtra por instituição sem join, e o histórico continua atribuído depois que um link é apagado.
- Um check obriga `institutionSlug` e `groupSlug` a serem os dois nulos ou os dois preenchidos.
- Apagar a conta apaga os eventos da instituição na mesma transação, em `UserService.delete`. Sem chave estrangeira, o banco não faz isso sozinho, e o slug liberado poderia ir para outra conta, que passaria a ver os eventos antigos. Todo caminho que apaga conta passa por esse método: a exclusão pela própria instituição em `/institution/conta` e a limpeza das contas não confirmadas.

## Exclusão da conta

A instituição apaga a própria conta no painel, em `/institution/conta`. O painel pede a senha de novo e chama `DELETE /api/v1/auth/institution/me`, que aceita 5 tentativas a cada 15 minutos. Com a senha certa, a exclusão é imediata. O pedido é atendido na hora, sem fila e sem prazo de espera.

`UserService.delete` apaga, numa transação só:

1. As linhas de `game_event` com o `institutionSlug` da conta, por `DELETE` explícito, porque não há chave estrangeira.
2. A linha de `user`. As chaves estrangeiras apagam junto os links de `invite_link`, os aceites de `user_consent` e os tokens de `refresh_token` e `magic_link_token`.

Se qualquer passo falha, nada é apagado. Depois da exclusão, o slug fica livre, e uma conta nova com o mesmo slug não vê nenhum evento da conta apagada. Os eventos sem instituição, de quem jogou sem link, ficam, porque não identificam a instituição.

Pedido por outro canal, como e-mail ao encarregado de dados, ainda não tem rotina no back. O prazo proposto é de até 30 dias, com o time rodando a mesma exclusão. O canal e o prazo dependem de decisão de produto, na decisão 5 abaixo.

## Tabelas

### user

Conta de quem acessa o dashboard. Na v1, cada instituição tem uma conta, com `role` igual a `institution`.

| Coluna | Tipo | Significado | Origem |
|---|---|---|---|
| `id` | uuid, PK | Identificador da conta | Banco |
| `email` | varchar, unique | E-mail de login | Back, no cadastro |
| `role` | enum `player`, `institution`, `admin`, padrão `institution` | Papel da conta. A v1 só usa `institution` | Back, no cadastro |
| `isEmailVerified` | boolean | Se o e-mail foi confirmado | Back, na confirmação |
| `isActive` | boolean | Se a conta pode entrar | Back |
| `isApproved` | boolean, padrão `true` | Se a Bolder liberou a conta para o painel. Com `REGISTRATION_REQUIRES_APPROVAL=true`, a conta nova nasce com `false` e o login recusa a conta. As contas criadas antes da [#382](https://github.com/bolder42/desconfia/issues/382) ficaram com `true` | Back, no cadastro, e o comando `institution:approve:prod` |
| `lastLoginAt` | timestamp, nulo | Último login | Back, no login |
| `institutionSlug` | varchar, nulo, unique | Chave de tenancy. Toda consulta do dashboard filtra por ela. Fica nulo até o onboarding, e várias contas podem estar nesse estado | Back, no onboarding |
| `institutionName` | varchar, nulo | Nome da instituição exibido no dashboard | Back, no onboarding |
| `passwordHash` | varchar, nulo | Hash argon2id da senha. Nunca sai numa resposta da API | Back, no cadastro e no reset |
| `createdAt` | timestamp | Criação da conta | Banco |
| `updatedAt` | timestamp | Última alteração da conta | Banco |

Retenção proposta: enquanto a conta existir. Uma conta que não confirma o e-mail em 24 horas é apagada pela limpeza que o back roda a cada hora. A exclusão pedida pela instituição está em Exclusão da conta, abaixo.

### user_consent

Registro de cada aceite dos termos por uma conta. A tabela só recebe inserções. Aceitar uma versão nova cria outra linha.

| Coluna | Tipo | Significado | Origem |
|---|---|---|---|
| `id` | uuid, PK | Identificador do aceite | Banco |
| `userId` | uuid, FK para `user` | Conta que aceitou | Back |
| `type` | enum `institution_terms` | Documento aceito | Back |
| `version` | varchar | Data de publicação do texto aceito, no formato `AAAA-MM-DD` | Back |
| `acceptedAt` | timestamp | Momento do aceite | Banco |
| `revokedAt` | timestamp, nulo | Momento da revogação. Nada grava esta coluna ainda | Back |

Retenção proposta: igual à da conta. A chave estrangeira apaga os aceites junto com a conta.

### magic_link_token

Token de uso único enviado por e-mail para confirmar o e-mail ou redefinir a senha.

| Coluna | Tipo | Significado | Origem |
|---|---|---|---|
| `id` | uuid, PK | Identificador do token | Banco |
| `token` | varchar | Hash do token enviado por e-mail | Back |
| `type` | enum `magic_link`, `verification`, `password_reset` | Finalidade. A v1 usa `verification`, na confirmação de e-mail do cadastro, e `password_reset`, no reset de senha da instituição | Back |
| `userId` | uuid, FK para `user` | Conta dona do token | Back |
| `expiresAt` | timestamp | Fim da validade | Back |
| `usedAt` | timestamp, nulo | Momento do uso | Back |
| `deviceNonce` | varchar, nulo | Vínculo com o aparelho que pediu o link | Back |
| `createdAt` | timestamp | Emissão | Banco |
| `userAgent` | varchar, nulo | Navegador que pediu o token | Back |
| `ipAddress` | varchar, nulo | IP que pediu o token | Back |

Retenção proposta: 30 dias depois de `expiresAt`. Nenhuma rotina apaga tokens vencidos hoje.

### refresh_token

Token emitido no login da instituição. O logout o revoga. O back não tem rota de refresh, então a sessão termina quando o token de acesso expira.

| Coluna | Tipo | Significado | Origem |
|---|---|---|---|
| `id` | uuid, PK | Identificador do token | Banco |
| `token` | varchar | Hash SHA-256 do token | Back |
| `userId` | uuid, FK para `user` | Conta dona do token | Back |
| `expiresAt` | timestamp | Fim da validade | Back |
| `revokedAt` | timestamp, nulo | Momento da revogação | Back |
| `replacedByToken` | varchar, nulo | Hash do token que substituiu este na rotação. Fica nulo, porque não há rotação | Back |
| `createdAt` | timestamp | Emissão | Banco |
| `userAgent` | varchar, nulo | Navegador da sessão | Back |
| `ipAddress` | varchar, nulo | IP da sessão | Back |

Retenção proposta: 30 dias depois de `expiresAt` ou de `revokedAt`, o que vier primeiro. Nenhuma rotina apaga tokens vencidos hoje.

### invite_link

Link de convite criado pela instituição, um por grupo. O link do jogo leva `institution` com o slug da instituição e `group` com o slug do grupo, como em `?institution=empresa-exemplo&group=equipe-1`.

| Coluna | Tipo | Significado | Origem |
|---|---|---|---|
| `id` | uuid, PK | Identificador do link | Banco |
| `institutionSlug` | varchar, FK para `user.institutionSlug` | Slug da instituição dona do link. Vem da sessão autenticada, nunca do formulário | Back |
| `groupSlug` | varchar | Slug do grupo, enviado como `group` no link. O back deriva de `groupName`, como deriva o slug da instituição do nome dela. Não se chama `group` porque a palavra é reservada no Postgres | Back |
| `groupName` | varchar | Nome do grupo, como "Equipe de vendas". Só o painel mostra | Instituição, no formulário de link |
| `createdAt` | timestamp | Criação do link | Banco |

O par `institutionSlug` e `groupSlug` é unique. Uma instituição não cria o mesmo grupo duas vezes. Dois nomes que dão o mesmo slug, como "Equipe 1" e "equipe 1", contam como o mesmo grupo, e o back responde 409.

Retenção proposta: até a instituição apagar o link. A chave estrangeira apaga os links junto com a conta.

### game_event

Um evento de jogo enviado pelo cliente. É a única fonte das métricas do dashboard. O cálculo está em [indicadores-do-dashboard.md](./indicadores-do-dashboard.md).

| Coluna | Tipo | Significado | Origem |
|---|---|---|---|
| `id` | uuid, PK | Identificador interno da linha | Banco |
| `eventId` | uuid, unique | Identificador do evento gerado no cliente. Um reenvio com o mesmo valor é ignorado | Cliente |
| `userId` | varchar | Id anônimo do jogador, lido do cookie `gp_distinct_id`. Obrigatório: um evento sem jogador contaria como sessão, mas nunca como jogador. A ingestão recusa o evento sem o cookie | Cliente |
| `sessionId` | varchar | Sessão de jogo. Base da contagem de sessões | Cliente |
| `type` | varchar | Nome do evento. Um tipo novo não exige migration | Cliente |
| `schemaVersion` | integer | Versão do contrato do evento | Cliente |
| `contentVersion` | varchar | Versão do conteúdo do jogo que o jogador viu | Cliente |
| `institutionSlug` | varchar, nulo | Instituição do link de convite que trouxe o jogador. Nulo sem link | Back, na ingestão |
| `groupSlug` | varchar, nulo | Grupo do link de convite. Nulo sem link | Back, na ingestão |
| `metadata` | jsonb | Propriedades específicas do evento, como fase e tentativa | Cliente |
| `timestamp` | timestamptz | Hora do evento no cliente | Cliente |
| `createdAt` | timestamp | Hora da gravação no servidor | Banco |

Índices e restrições:

- Unique em `eventId`. A ingestão grava com `ON CONFLICT ("eventId") DO NOTHING`, então o evento reenviado conta uma vez.
- Índice em `institutionSlug` e `timestamp`. Toda consulta do dashboard filtra por instituição e período.
- Índice em `timestamp` e `type`, que vem do gameplate e fica.
- Check `CHK_game_event_attribution`. Instituição e grupo ficam os dois nulos ou os dois preenchidos.

Retenção proposta: 24 meses a partir de `timestamp`. Depois disso, a linha é apagada.

### Tabelas de progressão

`badge`, `user_badge`, `user_progress`, `user_score` e `user_collectible` vêm das migrations do gameplate. Nenhuma entidade as mapeia e nenhum módulo grava nelas. Ficam no banco até alguma task precisar delas ou decidir removê-las.

`badge` tem o catálogo de medalhas que a migration `SeedBadges` grava, sem dado pessoal. As outras quatro ficam vazias.

Retenção proposta: não se aplica enquanto ninguém gravar nelas. Uma task que volte a usá-las define a retenção.

### migrations

Controle interno do TypeORM. Guarda as migrations já aplicadas. Não tem dado pessoal e não expira.

## Testes

- `back/test/core/database/schema.spec.ts` roda no CI, sem banco. Confere a ordem dos arquivos de migration e as entidades.
- `back/test/core/database/migrations.integration.spec.ts` roda só com `TEST_DATABASE_URL`. Aplica as 30 migrations num Postgres descartável e confere que as entidades não geram diferença. Testa a idempotência por `eventId`, o filtro por `institutionSlug` e o vínculo dos links com a conta. Roda `UserService.delete` contra o banco e confere que os eventos, os links, os aceites e os tokens da conta somem, que uma conta nova com o mesmo slug não vê evento nenhum e que uma falha no meio desfaz tudo. Por fim desfaz as quatro migrations da v1, confere que o esquema volta ao do gameplate e aplica de novo. O teste apaga todo o banco apontado e recusa um banco cujo nome não termine em `_test`.

## Decisões em aberto

1. **Retenção por tabela.** Os prazos acima são propostas e dependem de decisão de produto e de LGPD.
   - Aprovar os prazos como estão.
   - Definir outros prazos por tabela.
2. **Aceites depois da exclusão da conta.** A chave estrangeira apaga `user_consent` junto com a conta, como no gameplate.
   - Manter o cascade.
   - Guardar o aceite por um prazo depois da exclusão, como prova do consentimento.
3. **Eventos depois do prazo.** A proposta apaga a linha de `game_event`.
   - Apagar a linha.
   - Trocar por agregados por instituição, grupo e dia antes de apagar.
4. **Rotina de limpeza.** Nenhuma rotina aplica a retenção hoje.
   - Uma task nova cria um job agendado no back.
   - A limpeza fica manual até haver volume.
5. **Pedido de exclusão fora do painel.** A exclusão pelo painel é imediata. Falta definir se há outro canal.
   - Só o painel. Quem perdeu o acesso usa o reset de senha antes.
   - Um canal de atendimento, com prazo de até 30 dias e uma rotina para o time apagar a conta.
