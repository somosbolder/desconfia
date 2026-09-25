# Arquitetura e estrutura do repositório

> Decisão da spike [#3](https://github.com/bolder42/iss/issues/3). Data de referência: 25/09/2026. A stack está em [stack.md](./stack.md).
>
> Base: `Labs-de-Games/gameplate`, commit `8376df17`. Este documento descreve o layout que o ISS terá depois da importação da [#32](https://github.com/bolder42/iss/issues/32). Atualize-o no mesmo PR que mudar a estrutura.

## Decisão

O ISS mantém o monorepo da Rouanet como está: dois workspaces npm (`front` e `back`), orquestrados pelo Turborepo, com `nginx/` e os arquivos de Compose na raiz. Nada de Nx, `apps/` ou `libs/`, que aparecem no Architecture Decision Document histórico mas nunca chegaram ao código.

O código entra no `bolder42/iss` como cópia de `8376df17`, em um único commit que registra o SHA de origem. O histórico da Rouanet fica no gameplate. Portar uma correção da Rouanet para o ISS depois disso é manual.

## Respostas da spike

**P.1. Workspaces separados ou app único?** Separados, como já estão. O front é um app Next.js com o jogo dentro. O back é uma API NestJS. Juntar os dois em um app só exigiria reescrever o que já funciona.

**P.2. Qual gerenciador de workspaces?** npm workspaces com Turborepo, que é o que a base usa. O Turborepo roda `dev`, `lint`, `typecheck`, `build` e `test` nos dois workspaces e guarda cache de build.

**P.3. Qual a estrutura de pastas?** A da seção abaixo.

**P.4. O repositório precisa de um documento de arquitetura próprio?** Sim, é este. O `docs/ARCHITECTURE.md` do gameplate não vem na importação: ele está em inglês, descreve os minijogos culturais da Rouanet e já diverge do código em pontos como o quiz. Os contratos de API que ele documenta continuam valendo e serão resumidos aqui quando o ISS mexer neles.

## Estrutura

```
iss/
├── front/                    # workspace Next.js
│   ├── src/
│   │   ├── app/              # rotas do App Router
│   │   ├── game/             # Phaser: cenas, sistemas, mecânicas, objetos
│   │   ├── ui/               # overlays React: HUD e painéis
│   │   ├── components/       # componentes React compartilhados
│   │   ├── lib/              # clientes de API, auth e áudio
│   │   └── shared/           # tipos e utilitários do front
│   ├── public/assets/        # arte, som, mapas e dados por fase
│   └── AGENTS.md
├── back/                     # workspace NestJS
│   ├── src/
│   │   ├── core/             # banco, migrações, config
│   │   ├── modules/          # auth, users, game, progression, scoring, badges...
│   │   ├── common/
│   │   └── shared/
│   ├── test/
│   └── AGENTS.md
├── nginx/                    # proxy reverso e templates por ambiente
├── docs/                     # documentação do ISS
├── .agents/skills/           # skills de agente herdadas (Phaser 4, Next, NestJS)
├── .github/                  # CI/CD, templates de issue e PR
├── compose.{development,staging,production}.yaml
├── Makefile
├── turbo.json
├── biome.json
├── package.json              # raiz dos workspaces
└── AGENTS.md
```

## Fronteiras

- **Phaser e React conversam só pelo EventBus tipado.** O jogo fica em `front/src/game` e não importa componentes React. Os overlays em `front/src/ui` não mexem em cenas. Um painel novo (resposta de IA, pistas, feedback) escuta e emite eventos.
- **Conteúdo fica fora do código.** Textos, perguntas, quizzes, mapas e configuração de fase ficam em `front/public/assets/data/levels/<fase>/` como JSON, que é como a Rouanet já faz com `quizzes.json` e `works.json`. Trocar o conteúdo de uma fase não deve exigir mudar uma cena.
- **O gameplay roda no cliente.** O back persiste progresso, pontuação e eventos e agrega analytics. Regra de jogo nova vai para o front, a não ser que precise de validação que o cliente não pode fazer.
- **Tipos entre front e back continuam duplicados.** A Rouanet não resolveu como compartilhar contratos, e criar um `packages/shared` agora é mais do que a fase 1 precisa. Quando um DTO mudar, o PR muda os dois lados.

## O que a importação traz e o que fica de fora

| Item do gameplate | Na importação |
|---|---|
| `front/`, `back/`, `nginx/`, Compose, `Makefile`, `turbo.json`, `biome.json`, `tsconfig.json`, `package*.json` | Entra |
| `.github/workflows/`, `.husky/`, `commitlint.config.js`, `.env.example`, `.dockerignore`, `.gitattributes`, `.gitignore` | Entra, com destinos e segredos da Rouanet trocados |
| `front/AGENTS.md`, `back/AGENTS.md`, `.agents/skills/`, `skills-lock.json` | Entra |
| `AGENTS.md` da raiz | Não entra. O do ISS já é derivado dele. As seções de comandos e estrutura entram no do ISS |
| `README.md` | Reescrito para o ISS |
| `docs/` inteiro, `prompt.md`, `EVENTS.md` | Não entra. `EVENTS.md` volta como taxonomia do ISS quando os eventos da fase forem definidos |
| `.github/ISSUE_TEMPLATE`, template de PR | Não entra. O ISS já tem os seus |
| Arte, som, mapas e textos culturais | Entram para a base rodar. A substituição acontece nas tasks de conteúdo, seguindo a seção 6 do [mapeamento](./mapeamento-componentes.md) |
