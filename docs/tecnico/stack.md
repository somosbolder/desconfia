# Stack técnica

> Decisão da spike [#2](https://github.com/bolder42/iss/issues/2). Data de referência: 25/09/2026.
>
> Base: `Labs-de-Games/gameplate`, branch `develop`, commit `8376df17` (23/09/2026, merge do PR #803). As versões abaixo saem do `package-lock.json` desse commit, não da documentação da Rouanet.

## Decisão

O ISS herda a stack da Rouanet sem trocar nenhuma camada. A primeira fase precisa estar jogável em 20/10, e a base já tem engine, overlays, progressão, quiz, eventos, telemetria e pipeline de entrega funcionando. Trocar qualquer peça agora custaria mais do que o prazo aguenta.

A decisão muda só se a base não rodar ou se aparecer um risco concreto que ela não resolve.

A base roda. Em 25/09, uma cópia limpa de `8376df17` passou pelos passos do CI em `node:24.15.0-alpine`: `npm ci` (39 s), `typecheck`, `lint`, `build` e `test`, com 671 testes no front e 18 no back. Isso não cobre o ambiente Docker completo nem o deploy, que ficam para a [#32](https://github.com/bolder42/iss/issues/32).

## Stack

| Camada | Tecnologia | Versão travada no lockfile |
|---|---|---|
| Runtime | Node.js | 24.15.0 (CI e Dockerfiles) |
| Pacotes e workspaces | npm workspaces (`front`, `back`) | npm 11.12.1 |
| Orquestração | Turborepo | 2.9 |
| Frontend | Next.js (App Router) + React | 16.2 / 19.2 |
| Engine do jogo | Phaser, encapsulado em `front/src/game` | 4.2.1 |
| Estado de UI | Zustand | 5.0 |
| Componentes e estilo | Material UI + Emotion | 9 / 11 |
| Formulários e validação | React Hook Form + Zod | 7 / 4 |
| Backend | NestJS | 11.1 |
| Banco | PostgreSQL + TypeORM | 16 / 0.3.30 |
| Autenticação | Nenhuma. O jogo só tem modo convidado, identificado por um id no localStorage do front | |
| Telemetria | PostHog (`posthog-js` e `posthog-node`) | |
| TTS | ResponsiveVoice por proxy no Next.js, com fallback para Web Speech API | |
| Lint e formatação | Biome | 2.4 |
| Testes | Jest + Testing Library + happy-dom | 30 |
| Hooks de git | Husky + commitlint + lint-staged | |
| Infra | Docker Compose, nginx, Cloudflare Tunnel em produção | |
| CI/CD | GitHub Actions → GHCR → Coolify | |

A documentação anterior ([reuso-rouanet-modulos.md](./reuso-rouanet-modulos.md) e a seção 4 de [mapeamento-componentes.md](./mapeamento-componentes.md)) cita Next.js 14, React 18, Phaser 3.70, NestJS 10 e Jest 29. A Rouanet já migrou para as versões acima. Na divergência, vale esta tabela.

## Respostas da spike

**P.1. O que está sendo construído e que restrições isso impõe?** Um jogo 2D educativo que roda no navegador. A pessoa joga uma fase em que verifica respostas de IA antes de usá-las no trabalho. Isso pede engine 2D com tilemap e física leve, UI rica sobreposta ao jogo (painéis de resposta, pistas, feedback) e telemetria de aprendizagem. A base da Rouanet já resolve os três.

**P.2. Qual framework de frontend?** Next.js 16 com React 19 para o shell e os overlays, e Phaser 4 para o jogo. O Phaser fica isolado em `front/src/game` e conversa com o React por um EventBus tipado. A Rouanet migrou para o Phaser 4 recentemente (`docs/phaser-4-upgrade.md` no gameplate). O que existir de exemplo em Phaser 3 na internet não serve direto.

**P.3. Precisa de backend no lançamento?** O backend NestJS continua no repositório e no ambiente local. O gameplay roda no cliente e envia os eventos do jogo ao back pelo `POST /api/v1/events`. O jogo só tem modo convidado. O back não tem login, usuários nem papéis. Progresso e conquistas do convidado ficam no localStorage do front.

**P.4. Qual banco?** PostgreSQL 16 com TypeORM e migrações versionadas em `back/src/core/database/migrations`. O banco guarda os eventos do jogo na tabela `game_event` e o catálogo de conquistas na tabela `badge`. As tabelas de usuário, progressão e pontuação saíram junto com o login.

**P.5. Onde hospedar?** A base publica imagens no GHCR e dispara deploy no Coolify por webhook, com homologação e produção separadas. Produção expõe o app por Cloudflare Tunnel. O pipeline serve para o ISS, mas as imagens, os webhooks, o token do Coolify e o túnel apontam para a Rouanet. Trocar esses destinos pelos do ISS é trabalho da [#32](https://github.com/bolder42/iss/issues/32), e o ambiente de homologação do ISS ainda precisa ser criado.

**P.6. Qual ferramental mínimo para ter CI desde o primeiro dia?** O que a base já tem: `npm ci`, `typecheck`, `lint` (Biome), `build` e `test` (Jest), nessa ordem, no GitHub Actions com Node 24.15.0. Husky roda commitlint e typecheck no commit, e lint e testes no push. O CI está desligado desde 29/09 por falta de billing de Actions, e o `make check` roda os mesmos passos localmente.

## Riscos

- **Dependências sem versão fixa.** `next`, `react`, `typescript`, `jest`, `turbo` e o Biome estão como `latest` nos `package.json`. O `npm ci` respeita o lockfile, mas um `npm install` sobe majors sem aviso. Fixar as versões do lockfile nos `package.json` entra na [#32](https://github.com/bolder42/iss/issues/32).
- **Débito herdado.** Queda de frames, jogador atravessando plataformas móveis e contrato de tipos entre front e back ainda sem solução. A fase 1 do ISS não deve depender de plataformas móveis.
- **Documentação da Rouanet atrasada.** O `docs/ARCHITECTURE.md` do gameplate ainda lista o quiz como planejado, e ele já existe. Confira no código antes de confiar no documento.

## Fontes

- `package.json`, `package-lock.json`, `Makefile`, Dockerfiles, `compose.*.yaml` e `.github/workflows/` do gameplate em `8376df17`
- `docs/ARCHITECTURE.md` e `docs/phaser-4-upgrade.md` do gameplate
- [Mapeamento de componentes](./mapeamento-componentes.md), seção 9
