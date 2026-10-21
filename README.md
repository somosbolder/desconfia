# DesconfIA

Jogo que treina profissionais a verificar respostas de IA antes de usá-las no trabalho. É um subproduto da Rouanet (Guardião da Cultura) e herda o código dela.

A documentação começa em [docs/INDEX.md](./docs/INDEX.md). A stack está em [docs/tecnico/stack.md](./docs/tecnico/stack.md) e a estrutura do repositório em [docs/tecnico/arquitetura.md](./docs/tecnico/arquitetura.md).

## Primeiro dia

1. Peça acesso à organização bolder42 no GitHub, ao [ISS Board](https://github.com/orgs/bolder42/projects/14) e à pasta [[ISS-26] Projeto](https://drive.google.com/drive/folders/13850f5pNERkl7qYHxY5s2c-GEnI-_vfz) no Drive
2. Suba o jogo com os passos de [Rodar com Docker](#rodar-com-docker) e clique em Jogar em http://localhost
3. Rode `npm ci` na raiz
4. Leia a seção [Por onde começar](./docs/INDEX.md#por-onde-começar) do INDEX e o [CONTRIBUTING](./docs/CONTRIBUTING.md)
5. Pegue no board um card com a label `good first issue` e abra o primeiro PR para a `develop`, a branch de trabalho, seguindo o CONTRIBUTING

## Origem do código

Cópia de `Labs-de-Games/gameplate`, branch `develop`, commit `8376df17d165a27bca208068f546951d2a2251a9` (23/09/2026). O histórico anterior está no gameplate. Depois da importação, a base perdeu as fases, a música, a narrativa, os minijogos e as outras peças de conteúdo da Rouanet. O jogo abre numa fase vazia, e a [arquitetura](./docs/tecnico/arquitetura.md#o-que-sai-da-rouanet-na-limpeza) lista o que saiu e onde entra o conteúdo do DesconfIA.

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

Sobe o front e o nginx:

```bash
cp .env.example .env
make up
```

O jogo abre em http://localhost, e o botão Jogar entra como convidado numa fase vazia.

O primeiro `make up` leva uns 5 minutos por causa do build das imagens. Os erros do PostHog no console são esperados enquanto a chave do `.env` for a de exemplo.

Para parar: `make down`. `make help` lista os outros comandos.

O container do front roda com o UID e o GID de quem chama o `make`. Quem subiu o jogo antes dessa mudança tem volumes e arquivos com dono root. Nesse caso, rode `make development-reset` uma vez antes do `make up`. O alvo apaga os volumes de desenvolvimento e devolve ao seu usuário os arquivos do repositório que estão com dono root.

## Verificações do CI

O CI roda `typecheck`, `lint`, `build` e `test` em todo PR, nessa ordem, no runner self-hosted descrito em [Runner do CI](./docs/tecnico/arquitetura.md#runner-do-ci). O PR só entra com o CI verde.

Dois checks rodam junto. O `Branch policy` confere o nome da branch e a base do PR. O `Docs policy` falha quando o PR muda código sem mudar a documentação, como explica a seção [Documentação no PR](./docs/CONTRIBUTING.md#documentação-no-pr) do CONTRIBUTING.

O Husky roda `typecheck` e Biome no commit, e `lint` e `test` no push. O push falha se algum deles falhar.

## Deploy

Os workflows de CD publicam a imagem do front em `ghcr.io/bolder42/desconfia-front` e disparam o deploy no Coolify por webhook. A chave do PostHog entra no build pelas variables `NEXT_PUBLIC_POSTHOG_KEY` e `NEXT_PUBLIC_POSTHOG_HOST` do repositório, em Settings, Secrets and variables, Actions. Sem elas, a imagem sai sem PostHog.

### Homologação

Todo merge na `develop` roda o `cd-staging.yml`. Ele publica a imagem como `desconfia-front:develop` e `desconfia-front:develop-<sha curto>` e chama o webhook de homologação do Coolify. Para publicar de novo sem merge, rode o workflow CD Staging na aba Actions, com a `develop` selecionada.

A homologação roda no recurso `desconfia-staging` do projeto `desconfia` no Coolify, criado na [#72](https://github.com/bolder42/desconfia/issues/72). Enquanto o domínio do jogo não sai, ela abre por um quick tunnel do Cloudflare, sem conta e sem token. A URL é aleatória, no formato `https://<palavras>.trycloudflare.com`, e muda sempre que o container `cloudflared` reinicia. Para achar a URL atual, abra os logs do `cloudflared` no recurso `desconfia-staging` e procure a linha com `trycloudflare.com`. A URL definitiva fica na [#194](https://github.com/bolder42/desconfia/issues/194). O passo de deploy falha se o Coolify responder com erro, e o log do passo mostra a resposta.

### Produção

Produção recebe só releases SemVer, publicadas a partir da `main`. Para abrir uma release, crie a `release/vX.Y.Z` a partir da `develop` e abra o PR para a `main`. Depois do merge e da tag, rode o workflow CD Production na aba Actions, com a `main` selecionada. Ele publica a imagem como `desconfia-front:main` e `desconfia-front:main-<sha curto>` e falha se for disparado de outra branch. O passo a passo, as janelas de release e o rollback estão em [VERSIONING.md](./docs/VERSIONING.md).

A produção roda no recurso `desconfia-production` do projeto `desconfia` no Coolify e abre em https://desconf-ia.com. O `cloudflared` do recurso conecta ao túnel `desconfia-production` da conta do Cloudflare com o token da variável `CLOUDFLARE_TUNNEL_TOKEN`, e o túnel publica `desconf-ia.com` e `www.desconf-ia.com` em `http://nginx:80`. O CD Production chama o webhook do recurso pelo secret `COOLIFY_WEBHOOK_URL_PRODUCTION`.
