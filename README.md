# ISS

Jogo que treina profissionais a verificar respostas de IA antes de usá-las no trabalho. É um subproduto da Rouanet (Guardião da Cultura) e herda o código dela.

A documentação começa em [docs/INDEX.md](./docs/INDEX.md). A stack está em [docs/tecnico/stack.md](./docs/tecnico/stack.md) e a estrutura do repositório em [docs/tecnico/arquitetura.md](./docs/tecnico/arquitetura.md).

## Primeiro dia

1. Peça acesso à organização bolder42 no GitHub, ao [ISS Board](https://github.com/orgs/bolder42/projects/14) e à pasta [[ISS-26] Projeto](https://drive.google.com/drive/folders/13850f5pNERkl7qYHxY5s2c-GEnI-_vfz) no Drive
2. Suba o jogo com os passos de [Rodar com Docker](#rodar-com-docker) e clique em Jogar em http://localhost
3. Rode `npm ci` e `make check` na raiz. Os dois precisam passar antes do primeiro commit
4. Leia a seção [Por onde começar](./docs/INDEX.md#por-onde-começar) do INDEX e o [CONTRIBUTING](./docs/CONTRIBUTING.md)
5. Pegue no board um card com a label `good first issue` e abra o primeiro PR para a `develop`, a branch de trabalho, seguindo o CONTRIBUTING

## Origem do código

Cópia de `Labs-de-Games/gameplate`, branch `develop`, commit `8376df17d165a27bca208068f546951d2a2251a9` (23/09/2026). O histórico anterior está no gameplate. Depois da importação, a base perdeu as fases, a música, a narrativa, os minijogos e as outras peças de conteúdo da Rouanet. O jogo abre numa fase vazia, e a [arquitetura](./docs/tecnico/arquitetura.md#o-que-sai-da-rouanet-na-limpeza) lista o que saiu e onde entra o conteúdo do ISS.

Para comparar com o upstream ou trazer uma correção, adicione o remote:

```bash
git remote add upstream https://github.com/Labs-de-Games/guardiao-da-cultura.git
git fetch upstream
```

O upstream reescreveu o histórico, e `8376df17` corresponde a `f5b39bd5` no histórico novo. O fluxo está em [Upstream do gameplate](./docs/tecnico/arquitetura.md#upstream-do-gameplate).

## Pré-requisitos

- Node.js 24.15.0 e npm 11, a versão que o CI e os Dockerfiles usam
- Docker com Compose

## Rodar com Docker

Sobe front, back, PostgreSQL e nginx:

```bash
cp .env.example .env
make up
make db-migrate
```

O jogo abre em http://localhost, e o botão Jogar entra como convidado numa fase vazia. A API responde em http://localhost/api/v1. O `make db-migrate` só é necessário na primeira vez e depois de cada migração nova, porque o back não roda migrações sozinho.

O primeiro `make up` leva uns 5 minutos por causa do build das imagens. Os erros do PostHog no console são esperados enquanto a chave do `.env` for a de exemplo.

Para parar: `make down`. `make help` lista os outros comandos.

## Verificações do CI

O CI roda estes passos em todo PR, no runner self-hosted descrito em [Runner do CI](./docs/tecnico/arquitetura.md#runner-do-ci). Para rodar os mesmos passos na sua máquina:

```bash
npm ci
make check
```

O `make check` roda `typecheck`, `lint`, `build` e `test`, nessa ordem. O Husky roda `typecheck` e Biome no commit, e `lint` e `test` no push. O push falha se algum deles falhar.

## Deploy

O pipeline herdado publica imagens em `ghcr.io/bolder42/iss-*` e dispara o Coolify por webhook. O ISS ainda não tem ambiente de homologação, então os workflows de CD falham de propósito até os secrets `COOLIFY_WEBHOOK_URL_STAGING`, `COOLIFY_WEBHOOK_URL_PRODUCTION` e `COOLIFY_TOKEN` existirem no repositório.
