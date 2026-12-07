# Stack técnica

> Decisão da spike [#2](https://github.com/bolder42/desconfia/issues/2). Data de referência: 25/09/2026.
>
> Base: `Labs-de-Games/gameplate`, branch `develop`, commit `8376df17` (23/09/2026, merge do PR #803). As versões abaixo saem do `package-lock.json` desse commit, não da documentação da Rouanet.

## Decisão

O DesconfIA herda a stack da Rouanet sem trocar nenhuma camada. A primeira fase precisa estar jogável em 20/10, e a base já tem engine, overlays, progressão, quiz, eventos, telemetria e pipeline de entrega funcionando. Trocar qualquer peça agora custaria mais do que o prazo aguenta.

A decisão muda só se a base não rodar ou se aparecer um risco concreto que ela não resolve.

A base roda. Em 25/09, uma cópia limpa de `8376df17` passou pelos passos do CI em `node:24.15.0-alpine`: `npm ci` (39 s), `typecheck`, `lint`, `build` e `test`, com 671 testes no front e 18 no back. Isso não cobre o ambiente Docker completo nem o deploy, que ficam para a [#32](https://github.com/bolder42/desconfia/issues/32).

## Stack

| Camada | Tecnologia | Versão travada no lockfile |
|---|---|---|
| Runtime | Node.js | 24.15.0 (CI e Dockerfiles) |
| Pacotes e workspaces | npm workspaces (`front`, `back`) | npm 11.12.1 |
| Orquestração | Turborepo | 2.9 |
| Frontend | Next.js (App Router) + React | 16.2 / 19.2 |
| Backend | NestJS, recolocado pela [#269](https://github.com/bolder42/desconfia/issues/269) para o dashboard institucional | 11.1 |
| Banco | PostgreSQL com TypeORM e migrations versionadas | 16 / 0.3 |
| Limite de taxa do back | `@nestjs/throttler`, no `POST /api/v1/events` | 6.8 |
| Engine do jogo | Phaser, encapsulado em `front/src/game` | 4.2.1 |
| Estado de UI | Zustand | 5.0 |
| Componentes e estilo | Material UI + Emotion | 9 / 11 |
| Formulários e validação | React Hook Form + Zod | 7 / 4 |
| Autenticação | O jogo não tem login. O jogador é convidado, identificado por um id no localStorage do front. A instituição entra no painel com e-mail e senha, pela [#271](https://github.com/bolder42/desconfia/issues/271), ou com a conta Google, pela [#341](https://github.com/bolder42/desconfia/issues/341): NextAuth com Credentials e Google no front, ID token do Google conferido no back com google-auth-library, JWT do Nest com `@nestjs/jwt` e Passport no back e senha em hash argon2id. A confirmação de e-mail do cadastro e o reset de senha mandam um link de uso único por e-mail, por SMTP com nodemailer. Em produção, a conta nova só entra depois da liberação da Bolder, pela [#382](https://github.com/bolder42/desconfia/issues/382) | next-auth 5.0.0-beta.32, nodemailer 8, google-auth-library 10 |
| Telemetria | PostHog (`posthog-js`) | |
| TTS | ResponsiveVoice por proxy no Next.js, com fallback para Web Speech API | |
| Lint e formatação | Biome | 2.4 |
| Testes | Jest + Testing Library + happy-dom | 30 |
| Testes no navegador | Playwright, só na máquina local. Veja [Testes no navegador](../../README.md#testes-no-navegador) | 1.64 |
| Hooks de git | Husky + commitlint + lint-staged | |
| Infra | Docker Compose, nginx, Cloudflare Tunnel em produção | |
| CI/CD | GitHub Actions → GHCR → VPS | |

A documentação anterior ([reuso-rouanet-modulos.md](./reuso-rouanet-modulos.md) e a seção 4 de [mapeamento-componentes.md](./mapeamento-componentes.md)) cita Next.js 14, React 18, Phaser 3.70, NestJS 10 e Jest 29. A Rouanet já migrou para as versões acima. Na divergência, vale esta tabela.

## Conta do DesconfIA

Todas as contas e e-mails do DesconfIA são @somosbolder. A conta do DesconfIA é `producao@somosbolder.com.br`. Ela vale para o SMTP, para o projeto do Google Cloud e para o cliente OAuth do login com Google. Nos termos de uso, quem oferece e responde pelo jogo continua sendo o Instituto 42 Rio.

A troca no Coolify e no Google Cloud é manual e ainda está pendente. Até lá, o envio sai de `no-reply@somosbolder.com`, e o cliente OAuth continua no projeto do Google Cloud em que foi criado.

## Envio de e-mail

O back envia os e-mails de confirmação de cadastro e de reset de senha por SMTP. A configuração de homologação e produção vem da [#340](https://github.com/bolder42/desconfia/issues/340). A daily de 17/11 decidiu que os e-mails saem de uma conta da Bolder e nunca de um endereço da 42.

| Item | Valor |
|---|---|
| Conta | `producao@somosbolder.com.br`, no Google Workspace da Bolder |
| Conta em uso até a troca no Coolify | `no-reply@somosbolder.com`, do Lucas |
| Servidor | `smtp.gmail.com`, porta 587, com STARTTLS |
| Autenticação | Senha de app da conta. A senha de login da conta não entra no back |

| Variável | Valor em homologação e produção |
|---|---|
| `SMTP_HOST` | `smtp.gmail.com` |
| `SMTP_PORT` | `587` |
| `SMTP_USER` | O endereço da conta |
| `SMTP_PASSWORD` | A senha de app da conta |
| `EMAIL_FROM` | O remetente que aparece nos e-mails, por exemplo `DesconfIA <producao@somosbolder.com.br>` |

As cinco variáveis ficam no Coolify, nas variáveis de ambiente dos recursos `desconfia-staging` e `desconfia-production` do projeto `desconfia`. Nenhuma credencial fica no repositório.

Depois do deploy, o log do serviço `back` no Coolify mostra `SMTP connection verified` quando o back conecta ao `smtp.gmail.com`. A mensagem `SMTP connection check failed` indica conta, senha de app ou porta errada. O back sobe mesmo com a falha, mas nenhum e-mail sai.

Para trocar a senha de app, o dono da conta gera uma nova no Google, atualiza `SMTP_PASSWORD` nos dois recursos do Coolify e revoga a antiga. A troca só vale depois de um novo deploy.

## Liberação de instituições

Decisão da [#382](https://github.com/bolder42/desconfia/issues/382), combinada na daily de 27/11. Em produção, uma conta nova de instituição só entra no painel depois que a Bolder libera a conta. Em homologação, o cadastro continua aberto.

A conta nasce pendente quando `REGISTRATION_REQUIRES_APPROVAL=true`. A Bolder libera a conta com um comando no container do back. O convite por token ficou de fora. Ele pediria uma tabela de convites, um jeito de gerar o convite e a checagem do token nos dois caminhos de cadastro, inclusive no retorno do Google.

- A coluna `user.isApproved` guarda a liberação. A migration deixou as contas antigas liberadas
- O login por senha responde `403 account_pending_approval` depois da senha certa e do e-mail confirmado. O login com Google responde o mesmo e não abre sessão
- O aviso para a Bolder sai pelo SMTP de [Envio de e-mail](#envio-de-e-mail), para o endereço de `REGISTRATION_APPROVAL_EMAIL`, que deve ser `producao@somosbolder.com.br`, quando a conta pendente confirma o e-mail ou entra pelo Google pela primeira vez. Antes disso, a conta pode ser só um e-mail digitado errado, que a limpeza de 24 horas apaga
- `npm run institution:approve:prod -- <e-mail>` libera a conta e manda à instituição um e-mail com o link do login. Sem e-mail, o comando lista as contas pendentes. O código fica em `back/src/scripts/approve-institution.ts`
- Desligar a variável não libera as contas que já estão pendentes

O passo a passo de produção está em [Liberação de instituições](../../README.md#liberação-de-instituições), no README.

## Respostas da spike

**P.1. O que está sendo construído e que restrições isso impõe?** Um jogo 2D educativo que roda no navegador. A pessoa joga uma fase em que verifica respostas de IA antes de usá-las no trabalho. Isso pede engine 2D com tilemap e física leve, UI rica sobreposta ao jogo (painéis de resposta, pistas, feedback) e telemetria de aprendizagem. A base da Rouanet já resolve os três.

**P.2. Qual framework de frontend?** Next.js 16 com React 19 para o shell e os overlays, e Phaser 4 para o jogo. O Phaser fica isolado em `front/src/game` e conversa com o React por um EventBus tipado. A Rouanet migrou para o Phaser 4 recentemente (`docs/phaser-4-upgrade.md` no gameplate). O que existir de exemplo em Phaser 3 na internet não serve direto.

**P.3. Precisa de backend no lançamento?** Não. O PRD v1.1 tira o backend da Fase 1, e a [#116](https://github.com/bolder42/desconfia/issues/116) removeu o back. O gameplay roda no cliente e envia os eventos do jogo direto ao PostHog. O jogo só tem modo convidado. Progresso e conquistas do convidado ficam no localStorage do front. A [#269](https://github.com/bolder42/desconfia/issues/269) recolocou o back para o dashboard institucional. O jogo continua sem depender dele.

**P.4. Qual banco?** O jogo não usa banco. O que ele guarda fica no localStorage do navegador. O dashboard institucional usa PostgreSQL 16 com TypeORM, recolocado pela [#269](https://github.com/bolder42/desconfia/issues/269).

**P.5. Onde hospedar?** Numa VPS própria. O CD publica as imagens do front e do back no GHCR, e a VPS confere a cada 5 minutos e atualiza o front e o back sozinha, com homologação e produção separadas. Até 07/12, o deploy rodava no Coolify da VPS antiga, na Contabo, por webhook. Os Compose dos dois ambientes sobem o Postgres junto e expõem o app por Cloudflare Tunnel. Os passos estão em [Deploy](../../README.md#deploy), no README.

**P.6. Qual ferramental mínimo para ter CI desde o primeiro dia?** O que a base já tem: `npm ci`, `typecheck`, `lint` (Biome), `build` e `test` (Jest), nessa ordem, no GitHub Actions com Node 24.15.0, nos runners do GitHub. Husky roda commitlint e typecheck no commit, e lint e testes no push.

## Riscos

- **Dependências sem versão fixa.** `next`, `react`, `typescript`, `jest`, `turbo` e o Biome estão como `latest` nos `package.json`. O `npm ci` respeita o lockfile, mas um `npm install` sobe majors sem aviso. Fixar as versões do lockfile nos `package.json` entra na [#32](https://github.com/bolder42/desconfia/issues/32).
- **Débito herdado.** Queda de frames e jogador atravessando plataformas móveis ainda sem solução. A fase 1 do DesconfIA não deve depender de plataformas móveis.
- **Documentação da Rouanet atrasada.** O `docs/ARCHITECTURE.md` do gameplate ainda lista o quiz como planejado, e ele já existe. Confira no código antes de confiar no documento.

## Fontes

- `package.json`, `package-lock.json`, `Makefile`, Dockerfiles, `compose.*.yaml` e `.github/workflows/` do gameplate em `8376df17`
- `docs/ARCHITECTURE.md` e `docs/phaser-4-upgrade.md` do gameplate
- [Mapeamento de componentes](./mapeamento-componentes.md), seção 9
