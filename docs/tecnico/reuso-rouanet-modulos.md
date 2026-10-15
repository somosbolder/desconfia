# Reuso da Rouanet — Módulos do codebase

> Espelha o [documento do Drive](https://docs.google.com/document/d/1Ta6LxWoc7RvMVokE0KamhjOyhLYz4iPUgrzxhAz_bkw/edit). Detalhamento referenciado a partir da seção "Reuso da Rouanet" do [PRD de Escopo](../produto/prd-escopo.md).
>
> **Nome:** o jogo se chama DesconfIA. O original no Drive ainda usa o nome ISS, e este espelho mantém o texto dele.
>
> As versões desta tabela estão desatualizadas. A stack decidida, com as versões reais, está em [stack.md](./stack.md).
>
> O back do DesconfIA não tem os módulos Auth, Users, Admin, Progression e Scoring nem os badges por usuário. O jogo só tem modo convidado. O que continua no back está em [stack.md](./stack.md).
>
> Fonte: repositório `Labs-de-Games/gameplate` (branch `develop`, 97 commits à frente de `master`; ver `docs/ARCHITECTURE.md` lá). Ver também [mapeamento-componentes.md](./mapeamento-componentes.md) para o mapeamento detalhado de pontos de extensão e riscos de acoplamento.

## Stack técnico

| Camada | Tecnologia |
| --- | --- |
| Runtime | Node.js 24+, monorepo com Turborepo |
| Frontend | Next.js 14+ (App Router) + React 18+ + Phaser 3.70+ (jogo encapsulado em `front/src/game`) |
| Estado de UI | Zustand + React hooks (HUD e painéis) |
| Estilo | Material UI v9 + Emotion |
| Backend | NestJS 10+ + PostgreSQL 16 + TypeORM |
| Autenticação | Magic-link sem senha + JWT (15 min) + refresh token opaco (7 dias, rotacionado, hash SHA-256) |
| Analytics | PostHog (frontend e backend) |
| Infra | Docker Compose, nginx, GitHub Actions (CI + CD para GHCR), Coolify (deploy) |
| Lint / test | Biome, Jest |

## Reaproveitável quase 1:1

Infraestrutura e módulos genéricos, sem conteúdo específico de Rouanet:

- Todo o scaffold do monorepo (`front/` + `back/` + `nginx/`), pipeline de CI/CD (GitHub Actions → GHCR → Coolify) e ambiente Docker.
- Módulo Auth (magic-link + JWT + refresh) e módulo Users com roles (player / institution / admin) — já modela a estrutura B2B2C do ISS: institution mapeia a organização compradora, player mapeia o usuário final (Rafael).
- Módulo Admin (listagem de usuários, mudança de role, ativar/desativar) — reaproveitável para gestão de contas institucionais.
- Módulo Game (ingestão de eventos de jogabilidade via `POST /game/events`) — pipe genérico; precisa apenas de novos tipos de evento (ex.: `HALLUCINATION_FLAGGED`, `ANSWER_JUSTIFIED`) no lugar de `LEVEL_COMPLETED` / `ITEM_COLLECTED`.
- Módulo Progression (estado de progressão, estrelas, "Pistas" coletadas, `GET /progression/inventory`) — a abstração de "pista" pode virar "evidência de alucinação" coletada por cenário.
- Módulo de Quiz Final (validação de conhecimento ao fim da jornada) — já implementado no repositório da Rouanet; reaproveitável para o ISS com banco de perguntas próprio.
- Módulos Scoring (leaderboard, histórico de pontuação) e Badges (definições de badge, badges do usuário) — reaproveitáveis como estão.
- Módulo Analytics (log de eventos brutos, append-only) + integração PostHog — infraestrutura de medição já pronta.
- Padrão de EventBus tipado entre a cena Phaser e a camada de overlay React (HUD, evidence board, painéis modais) — arquitetura reaproveitável para qualquer nova UI de "situação/pergunta de IA" sobreposta ao jogo.
- NudgeManager + PlaceholderSystem + SpotlightSystem (sistema de dicas anti-bloqueio por inatividade, cooldown de 5 min, throttle de 1s) — adaptável para sinalizar ao jogador que está travado tentando identificar um erro de IA.
- Integração de TTS (ResponsiveVoice via proxy server-side + fallback Web Speech API nativo) — útil para "ler em voz alta" respostas geradas por IA no jogo.
- Convenções de colaboração com agentes de IA (`AGENTS.md`, `.agents/skills`, Conventional Commits) — já é o mesmo modelo de governança usado no próprio repositório do ISS.

## Débito técnico herdado

Se o fork partir do código como está, herda: quedas de frame, jogador atravessando plataformas móveis, sincronização manual de percussão nas trilhas geradas por IA (Suno). O contrato de tipos compartilhados entre front/back também ainda não está resolvido no projeto original (pendência arquitetural aberta).
