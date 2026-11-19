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

Sobe o front, o back, o Postgres e o nginx:

```bash
cp .env.example .env
make up
```

O jogo abre em http://localhost, e o botão Jogar entra como convidado numa fase vazia.

O primeiro `make up` leva uns 5 minutos por causa do build das imagens. Os erros do PostHog no console são esperados enquanto a chave do `.env` for a de exemplo.

Para parar: `make down`. `make help` lista os outros comandos.

### Back e banco

O back NestJS fica em `back/` e responde em http://localhost/api/v1. O nginx manda só `/api/v1/` para o back. As outras rotas `/api`, como `/api/tts`, continuam no Next.js.

- `curl http://localhost/api/v1/health` confere se o back está no ar
- `make db-migrate` roda as migrations pendentes
- `make db-migrate-create NAME=NomeDaMigration` cria uma migration vazia em `back/src/core/database/migrations/`
- `make db-migrate-revert` desfaz a última migration

### Painel da instituição

A instituição se cadastra em http://localhost/register e entra em http://localhost/login. O login abre `/institution`. O jogo continua sem login.

- `/register` pede nome da instituição, e-mail, senha e aceite dos [Termos de Uso](http://localhost/termos). O back manda um link de confirmação para `/verify-email`, que vale uma vez e expira em `EMAIL_VERIFICATION_EXPIRATION_MINUTES`
- Um e-mail que já tem conta recebe um erro no `/register`, e o back não grava nada nem manda e-mail. Uma conta que não confirma o e-mail em 24 horas é apagada. O back roda essa limpeza a cada hora, e um cadastro novo com o mesmo e-mail também apaga a conta vencida na hora
- O login só entra depois da confirmação. Com a senha certa e o e-mail sem confirmar, o `/login` oferece reenviar o link. O `/login` também avisa quando o back recusa por excesso de tentativas e quando o back está fora do ar, em vez de dizer que a senha está errada. Trocar a senha pelo reset também confirma o e-mail
- "Esqueci a senha", no `/login`, abre `/forgot-password`. O back manda por e-mail um link para `/reset-password`, que vale uma vez e expira em `PASSWORD_RESET_EXPIRATION_MINUTES`. Uma sessão aberta antes da troca de senha continua até o token expirar. A resposta é a mesma para um e-mail sem conta
- Sem `SMTP_HOST`, nenhum e-mail sai. Em desenvolvimento, o link aparece no log do back: `make development-logs`, procure por `[MockEmail]`
- O texto de `/termos` é provisório. Ele só tem placeholders até a definição do conteúdo
- O back cria a conta e deriva o slug do nome. O slug nunca vem do cliente. Um nome repetido ganha um sufixo no slug
- Em `/institution/conta`, a instituição exclui a própria conta. O back pede a senha de novo e apaga a conta, os links de convite e todos os eventos da instituição numa transação só
- O front guarda o token do back no cookie de sessão do NextAuth. O token vale pelo tempo de `JWT_EXPIRATION`, 8 horas por padrão. Depois disso, a instituição entra de novo
- Antes do primeiro login, rode `make db-migrate`

| Variável | Onde | Para quê |
|---|---|---|
| `JWT_SECRET` | back | Assina o token da instituição. Troque fora do desenvolvimento |
| `JWT_EXPIRATION` | back | Validade do token, no formato `8h` ou `15m` |
| `JWT_ISSUER` | back | Emissor do token, `desconfia` |
| `AUTH_SECRET` | front | Criptografa o cookie de sessão do NextAuth. Troque fora do desenvolvimento |
| `BACKEND_INTERNAL_URL` | front | Endereço do back para o servidor do Next.js. No Compose, `http://back:3001` |
| `FRONTEND_URL` | back | Endereço do front. Os links dos e-mails de confirmação e de reset apontam para ele |
| `SMTP_HOST`, `SMTP_PORT` | back | Servidor de e-mail. Vazio usa o serviço falso, que só escreve no log. A porta 587 usa STARTTLS e a 465, TLS direto |
| `SMTP_USER`, `SMTP_PASSWORD` | back | Login no SMTP. Os dois juntos, ou nenhum |
| `EMAIL_FROM` | back | Remetente dos e-mails |
| `PASSWORD_RESET_EXPIRATION_MINUTES` | back | Validade do link de reset, 30 minutos por padrão |
| `EMAIL_VERIFICATION_EXPIRATION_MINUTES` | back | Validade do link de confirmação de e-mail, 24 horas por padrão |

As rotas do back ficam em http://localhost/api/v1/docs:

- `POST /api/v1/auth/password/register`, `login`, `logout`, `verify-email/request`, `verify-email/confirm`, `reset/request` e `reset/confirm` são públicas
- `GET /api/v1/auth/institution/me`, `POST /api/v1/auth/institution/onboarding` e `POST /api/v1/auth/institution/terms` pedem o token da instituição

O Postgres de desenvolvimento usa o banco `desconfia`, na porta 5432 do host. As credenciais padrão estão no `.env.example` e valem só para desenvolvimento.

O container do front roda com o UID e o GID de quem chama o `make`. Quem subiu o jogo antes dessa mudança tem volumes e arquivos com dono root. Nesse caso, rode `make development-reset` uma vez antes do `make up`. O alvo apaga os volumes de desenvolvimento e devolve ao seu usuário os arquivos do repositório que estão com dono root.

## Testes no navegador

A suíte em `front/e2e` abre o jogo num Chromium sem janela, com o Playwright. Ela roda só na máquina de quem desenvolve. O CI não roda essa suíte.

Na primeira vez, baixe o Chromium do Playwright:

```bash
npx playwright install chromium
```

Com o jogo no ar pelo `make up`, rode:

```bash
make test-e2e
```

A suíte usa a porta do `FRONTEND_PORT` do `.env`, ou a 3000 sem ele. Ela confere que:

- o escritório carrega e desenha a fase
- `/game?andar=2`, `3` e `4` abrem o Arquivo Interno no andar pedido
- `/game?andar=5` mostra a pontuação final completa e volta ao escritório
- Tab esconde e mostra a barra lateral, e B abre e fecha a galeria de conquistas
- o computador do escritório abre o Arquivo Interno
- no andar 1, a Maria entrega a missão, o interruptor certo liga o terminal e o reparo de instrução fecha
- os reparos dos andares 2, 3 e 4 fecham, e o último leva à pontuação final

Para chegar a cada ponto sem andar com a Marli pelo mapa, os testes usam o gancho `window.__desconfiaTest`. Ele existe só fora de produção. Veja o gancho de teste em [Arquitetura](docs/tecnico/arquitetura.md).

Um erro sem tratamento, um erro no console ou uma resposta 4xx ou 5xx do próprio jogo reprova o teste. A exceção é o 404 do `intro_config.json`, um arquivo opcional que o jogo procura. As chamadas ao PostHog recebem uma resposta falsa, então os testes não geram eventos.

Os testes rodam um de cada vez. O Chromium desenha o jogo com a placa de vídeo, e a suíte leva uns 3 minutos. Sem WebGL, os testes reprovam, porque o jogo cai para o Canvas e perde as luzes. Numa máquina sem placa de vídeo, rode `E2E_SOFTWARE_GL=1 make test-e2e`. Assim o Chromium desenha o jogo em software, a uns 3 quadros por segundo, e a suíte leva bem mais. Não rode duas suítes ao mesmo tempo, porque elas dividem a pasta `front/test-results` e uma apaga os arquivos da outra. Quando um teste falha, o trace fica em `front/test-results`. Para abrir, rode `npx playwright show-trace` com o caminho do `trace.zip`.

## Verificações do CI

O CI roda `typecheck`, `lint`, `build` e `test` em todo PR, nessa ordem, nos runners self-hosted descritos em [Runner do CI](./docs/tecnico/arquitetura.md#runner-do-ci). O PR só entra com o CI verde.

Dois checks rodam junto. O `Branch policy` confere o nome da branch e a base do PR. O `Docs policy` falha quando o PR muda código sem mudar a documentação, como explica a seção [Documentação no PR](./docs/CONTRIBUTING.md#documentação-no-pr) do CONTRIBUTING.

Um push novo no PR cancela os checks que ainda rodam para o push anterior. Para mandar os jobs a outro runner, veja [Trocar de runner](./docs/tecnico/arquitetura.md#trocar-de-runner).

O Husky roda `typecheck` e Biome no commit, e `lint` e `test` no push. O push falha se algum deles falhar.

## Deploy

Os workflows de CD publicam a imagem do front em `ghcr.io/bolder42/desconfia-front` e disparam o deploy no Coolify por webhook. O mesmo pacote guarda o cache do build nas tags `buildcache-staging` e `buildcache-production`. Apagar essas tags só deixa o próximo build mais lento. A chave do PostHog entra no build pelas variables `NEXT_PUBLIC_POSTHOG_KEY` e `NEXT_PUBLIC_POSTHOG_HOST` do repositório, em Settings, Secrets and variables, Actions. Sem elas, a imagem sai sem PostHog.

Cada CD roda um deploy por vez. O deploy em andamento nunca é interrompido, e só o run mais recente espera na fila. A regra completa está em [Fila de jobs](./docs/tecnico/arquitetura.md#fila-de-jobs).

### Homologação

Todo merge na `develop` roda o `cd-staging.yml`. Ele publica a imagem como `desconfia-front:develop` e `desconfia-front:develop-<sha curto>` e chama o webhook de homologação do Coolify. Para publicar de novo sem merge, rode o workflow CD Staging na aba Actions, com a `develop` selecionada.

A homologação roda no recurso `desconfia-staging` do projeto `desconfia` no Coolify, criado na [#72](https://github.com/bolder42/desconfia/issues/72), e abre em https://staging.desconf-ia.com. O `cloudflared` do recurso conecta ao túnel `desconfia-staging` da conta do Cloudflare com o token da variável `CLOUDFLARE_TUNNEL_TOKEN`, e o hostname público do túnel aponta para `http://nginx:80`. O passo de deploy falha se o Coolify responder com erro, e o log do passo mostra a resposta.

### Produção

Produção recebe só releases SemVer, publicadas a partir da `main`. Uma release é um PR da `develop` para a `main`. Depois do merge e da tag, rode o workflow CD Production na aba Actions, com a `main` selecionada. Ele publica a imagem como `desconfia-front:main` e `desconfia-front:main-<sha curto>` e falha se for disparado de outra branch. O passo a passo, quando lançar e o rollback estão em [VERSIONING.md](./docs/VERSIONING.md).

A produção roda no recurso `desconfia-production` do projeto `desconfia` no Coolify e abre em https://desconf-ia.com. O `cloudflared` do recurso conecta ao túnel `desconfia-production` da conta do Cloudflare com o token da variável `CLOUDFLARE_TUNNEL_TOKEN`, e o túnel publica `desconf-ia.com` e `www.desconf-ia.com` em `http://nginx:80`. O CD Production chama o webhook do recurso pelo secret `COOLIFY_WEBHOOK_URL_PRODUCTION`.
