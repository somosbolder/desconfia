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

A instituição se cadastra em http://localhost/register e entra em http://localhost/login, com e-mail e senha ou com a conta Google. O login abre `/institution`. O jogo continua sem login.

- `/register` pede nome da instituição, e-mail, senha e aceite dos [Termos de Uso](http://localhost/termos). O back manda um link de confirmação para `/verify-email`, que vale uma vez e expira em `EMAIL_VERIFICATION_EXPIRATION_MINUTES`
- Um e-mail que já tem conta recebe um erro no `/register`, e o back não grava nada nem manda e-mail. Uma conta que não confirma o e-mail em 24 horas é apagada. O back roda essa limpeza a cada hora, e um cadastro novo com o mesmo e-mail também apaga a conta vencida na hora
- Com `REGISTRATION_REQUIRES_APPROVAL=true`, a conta nova nasce pendente, pelo `/register` ou pelo Google. O login da conta pendente mostra no `/login` que a conta aguarda a liberação da Bolder. O endereço de `REGISTRATION_APPROVAL_EMAIL` recebe um aviso quando a conta pendente confirma o e-mail ou entra pelo Google pela primeira vez. Em desenvolvimento a variável fica desligada. Para testar, ligue a variável no `.env` e libere a conta com `make development-shell-back` e `npm run institution:approve -- <e-mail>`. A seção [Liberação de instituições](#liberação-de-instituições) tem o passo a passo de produção
- O login só entra depois da confirmação. Com a senha certa e o e-mail sem confirmar, o `/login` oferece reenviar o link. O `/login` também avisa quando o back recusa por excesso de tentativas e quando o back está fora do ar, em vez de dizer que a senha está errada. Trocar a senha pelo reset também confirma o e-mail
- "Esqueci a senha", no `/login`, abre `/forgot-password`. O back manda por e-mail um link para `/reset-password`, que vale uma vez e expira em `PASSWORD_RESET_EXPIRATION_MINUTES`. Uma sessão aberta antes da troca de senha continua até o token expirar. A resposta é a mesma para um e-mail sem conta
- Sem `SMTP_HOST`, nenhum e-mail sai. Em desenvolvimento, o link aparece no log do back: `make development-logs`, procure por `[MockEmail]`
- O resumo em `/institution` mostra jogadores, sessões, conclusão da fase, retry por desafio e o funil, com filtros de período e grupo. Ele lê `GET /api/v1/dashboard/metrics` pelo BFF `/api/institution/dashboard/metrics`, nunca o PostHog. Um recorte com menos de 10 jogadores aparece como "amostra insuficiente". A seção "Tentativas: sua instituição e o geral" compara as tentativas por desafio com as de todas as pessoas que jogaram, por `GET /api/v1/dashboard/benchmark`
- "Entrar com Google" só aparece com `AUTH_GOOGLE_ID` e `AUTH_GOOGLE_SECRET` definidos. O back confere o ID token do Google com `GOOGLE_CLIENT_ID`, que o Compose de desenvolvimento preenche com `AUTH_GOOGLE_ID`. Uma conta nova pelo Google já tem o e-mail confirmado e passa pelo onboarding de nome e termos. Um e-mail que já tem conta confirmada entra na mesma conta. Uma conta com o e-mail ainda sem confirmar é apagada, e o Google abre uma conta nova sem senha, que passa pelo onboarding. Assim, quem cadastrou o e-mail de outra pessoa não fica com a senha da conta. Um e-mail de jogador é recusado
- Para testar o Google, crie um cliente OAuth do tipo "Aplicativo da Web" no Google Cloud, com `http://localhost/api/auth/callback/google` como URI de redirecionamento autorizado
- O texto de `/termos` é provisório. Ele só tem placeholders até a definição do conteúdo
- O back cria a conta e deriva o slug do nome. O slug nunca vem do cliente. Um nome repetido ganha um sufixo no slug
- Em `/institution/links`, a instituição cria um link de convite por grupo, copia e apaga. O nome do grupo é livre, e o back deriva o slug dele. O link abre o jogo sem cadastro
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
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | front | Cliente OAuth do login com Google. Vazio desliga o botão |
| `GOOGLE_CLIENT_ID` | back | O mesmo `AUTH_GOOGLE_ID`. O back só aceita ID token emitido para esse cliente |
| `REGISTRATION_REQUIRES_APPROVAL` | back | `true` faz a conta nova esperar a liberação da Bolder. `false` por padrão |
| `REGISTRATION_APPROVAL_EMAIL` | back | Quem recebe o aviso de conta nova aguardando liberação. Vazio, o back só escreve no log |

As rotas do back ficam em http://localhost/api/v1/docs:

- `POST /api/v1/auth/password/register`, `login`, `logout`, `verify-email/request`, `verify-email/confirm`, `reset/request` e `reset/confirm` são públicas, assim como `POST /api/v1/auth/google/login`
- `GET /api/v1/auth/institution/me`, `POST /api/v1/auth/institution/onboarding` e `POST /api/v1/auth/institution/terms` pedem o token da instituição
- `GET`, `POST` e `DELETE /api/v1/invite-links` pedem o token da instituição. `POST /api/v1/invite-links/claim` é pública e grava o cookie `gp_invite` do jogador

O Postgres de desenvolvimento usa o banco `desconfia`, na porta 5432 do host. As credenciais padrão estão no `.env.example` e valem só para desenvolvimento.

O container do front roda com o UID e o GID de quem chama o `make`. Quem subiu o jogo antes dessa mudança tem volumes e arquivos com dono root. Nesse caso, rode `make development-reset` uma vez antes do `make up`. O alvo apaga os volumes de desenvolvimento e devolve ao seu usuário os arquivos do repositório que estão com dono root.

### Eventos do jogo

O jogo grava cada evento no back com `POST /api/v1/events`, sem login. O contrato e os cookies que o back lê estão na seção Ingestão de eventos do [esquema do dashboard](docs/tecnico/esquema-dashboard-institucional.md#ingestão-de-eventos).

| Variável | Padrão | Para quê |
|---|---|---|
| `INVITE_COOKIE_SECRET` | nenhum, obrigatória | Chave do HMAC do cookie `gp_invite`, com 32 caracteres ou mais. Gere uma por ambiente com `openssl rand -base64 48` |
| `EVENTS_RATE_LIMIT_PER_IP` | `120` | Eventos por IP em cada janela. Acima disso, o back responde 429 |
| `EVENTS_RATE_LIMIT_PER_SESSION` | `60` | Eventos por `sessionId` em cada janela |
| `EVENTS_RATE_LIMIT_WINDOW_MS` | `60000` | Tamanho da janela, em milissegundos |
| `TRUST_PROXY` | `loopback,linklocal,uniquelocal` | Proxies em que o back confia para ler o IP do cliente no `X-Forwarded-For`. Sem isso, todo jogador teria o IP do nginx e dividiria um limite só |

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
- Tab esconde e mostra a barra lateral, e o E no quadro do escritório abre e fecha o painel de conquistas
- o computador do escritório abre o Arquivo Interno
- no andar 1, a Maria entrega a missão, o interruptor certo liga o terminal e o reparo de instrução fecha
- os reparos dos andares 2, 3 e 4 fecham, e o último leva à pontuação final

Para chegar a cada ponto sem andar com a Marli pelo mapa, os testes usam o gancho `window.__desconfiaTest`. Ele existe só fora de produção. Veja o gancho de teste em [Arquitetura](docs/tecnico/arquitetura.md).

Um erro sem tratamento, um erro no console ou uma resposta 4xx ou 5xx do próprio jogo reprova o teste. A exceção é o 404 do `intro_config.json`, um arquivo opcional que o jogo procura. As chamadas ao PostHog recebem uma resposta falsa, então os testes não geram eventos.

Os testes rodam um de cada vez. O Chromium desenha o jogo com a placa de vídeo, e a suíte leva uns 3 minutos. Sem WebGL, os testes reprovam, porque o jogo cai para o Canvas e perde as luzes. Nos testes, o Chromium decodifica vídeo na CPU, porque decodificar o vídeo de abertura na placa derruba o processo da placa e o WebGL junto. Numa máquina sem placa de vídeo, rode `E2E_SOFTWARE_GL=1 make test-e2e`. Assim o Chromium desenha o jogo em software, a uns 3 quadros por segundo, e a suíte leva bem mais. Não rode duas suítes ao mesmo tempo, porque elas dividem a pasta `front/test-results` e uma apaga os arquivos da outra. Quando um teste falha, o trace fica em `front/test-results`. Para abrir, rode `npx playwright show-trace` com o caminho do `trace.zip`.

## Verificações do CI

O CI roda `typecheck`, `lint`, `build` e `test` em todo PR, nessa ordem, nos runners do GitHub descritos em [Runner do CI](./docs/tecnico/arquitetura.md#runner-do-ci). O PR só entra com o CI verde.

Dois checks rodam junto. O `Branch policy` confere o nome da branch e a base do PR. O `Docs policy` falha quando o PR muda código sem mudar a documentação, como explica a seção [Documentação no PR](./docs/CONTRIBUTING.md#documentação-no-pr) do CONTRIBUTING.

Um push novo no PR cancela os checks que ainda rodam para o push anterior. Para mandar os jobs a outro runner, veja [Trocar de runner](./docs/tecnico/arquitetura.md#trocar-de-runner).

O Husky roda `typecheck` e Biome no commit, e `lint` e `test` no push. O push falha se algum deles falhar.

## Deploy

Os workflows de CD publicam a imagem do front em `ghcr.io/bolder42/desconfia-front` e a do back em `ghcr.io/bolder42/desconfia-back`. As duas imagens saem no mesmo job, uma depois da outra, para que um runner próprio pequeno, escolhido pela variable `RUNNER_LABELS`, nunca construa duas ao mesmo tempo. Cada pacote guarda o cache do build nas tags `buildcache-staging` e `buildcache-production`. Apagar essas tags só deixa o próximo build mais lento. O job de build não tem limite de tempo próprio. Um build sem cache, depois de mudar dependências ou um Dockerfile, pode passar de 30 minutos entre as duas imagens e a gravação do cache. Se o job cai durante o `exporting cache to registry`, o cache não é gravado e o run seguinte também começa sem cache. A chave do PostHog entra no build pelas variables `NEXT_PUBLIC_POSTHOG_KEY` e `NEXT_PUBLIC_POSTHOG_HOST` do repositório, em Settings, Secrets and variables, Actions. Sem elas, a imagem sai sem PostHog.

Os Compose de homologação e produção sobem cinco serviços: `cloudflared`, `nginx`, `front`, `back` e `postgres`. O nginx manda `/api/v1/` para o back e o resto para o front. Ele não espera o back para subir. Se o back cair, o jogo continua no ar e `/api/v1/` responde 502 até o back voltar.

O back roda as migrations pendentes toda vez que o container sobe, antes de abrir a porta. Não existe passo manual de migration no deploy. Se uma migration falha, o container sai com erro e o health check não passa. O erro aparece no log do serviço `back`, como mostra [Logs](#logs).

O health check do back chama `/api/v1/health` a cada 10 segundos, com 60 segundos de tolerância no início para as migrations. O do Postgres usa `pg_isready`. O Postgres não publica porta e só o back fala com ele, pela rede `backend`. Os dados ficam no volume `postgres_data`. Backup e restauração estão em [backup-postgres.md](./docs/tecnico/backup-postgres.md).

Cada ambiente precisa destas variáveis, além das que já existiam:

| Variável | Obrigatória | Padrão | Uso |
|---|---|---|---|
| `POSTGRES_PASSWORD` | Sim | Nenhum | Senha do Postgres. Use só letras e números, porque ela entra também na `DATABASE_URL` do back. `openssl rand -hex 32` gera uma assim |
| `JWT_SECRET` | Sim | Nenhum | Assina os tokens de acesso que o back emite para as instituições. `openssl rand -base64 32` gera um |
| `INVITE_COOKIE_SECRET` | Sim | Nenhum | Assina o cookie `gp_invite` do back, que liga o jogador ao link de convite. Precisa de no mínimo 32 caracteres. `openssl rand -hex 32` gera um |
| `AUTH_SECRET` | Sim | Nenhum | Criptografa o cookie de sessão do NextAuth no front. `openssl rand -base64 32` gera um |
| `POSTGRES_USER` | Não | `desconfia` | Usuário do Postgres |
| `POSTGRES_DB` | Não | `desconfia` | Banco do Postgres |
| `FRONTEND_URL` | Não | `https://staging.desconf-ia.com` na homologação e `https://desconf-ia.com` na produção | Origem que o CORS do back aceita |
| `LOG_LEVEL` | Não | `info` | Nível de log do back |
| `BACKEND_PORT` | Não | `3001` | Porta do back dentro da rede do Compose |
| `SMTP_HOST` | Não | Vazio | Servidor SMTP dos e-mails de confirmação e de troca de senha. Vazio, o back usa o serviço de e-mail de mentira, que não envia nada |
| `SMTP_PORT` | Não | `587` | Porta do SMTP. A 587 usa STARTTLS e a 465 usa TLS desde o início |
| `SMTP_USER` e `SMTP_PASSWORD` | Não | Vazio | Credenciais do SMTP. As duas entram juntas, ou o back não sobe |
| `EMAIL_FROM` | Não | `DesconfIA <nao-responda@desconfia.exemplo>` | Remetente dos e-mails do back |
| `BACKEND_INTERNAL_URL` | Não | `http://back:3001` | Endereço do back para o código de servidor do front |
| `AUTH_URL` | Não | `https://staging.desconf-ia.com` na homologação e `https://desconf-ia.com` na produção | Origem pública do site para o NextAuth. Ele monta o `redirect_uri` do Google e os cookies de sessão a partir dela. Sem ela, o Google recebe `http://0.0.0.0:3000` e recusa o login |
| `AUTH_TRUST_HOST` | Não | `true` | Faz o NextAuth aceitar o host que o nginx repassa. Sem ele, o login falha em produção |
| `AUTH_GOOGLE_ID` e `AUTH_GOOGLE_SECRET` | Não | Vazio | Cliente OAuth do login com Google, no front. Vazio, os botões do Google não aparecem |
| `GOOGLE_CLIENT_ID` | Não | Vazio | O mesmo valor de `AUTH_GOOGLE_ID`, no back. Vazio, `POST /api/v1/auth/google/login` responde 503 |
| `REGISTRATION_REQUIRES_APPROVAL` | Não | `false` na homologação e `true` na produção | Com `true`, a conta nova de instituição só entra no painel depois da liberação da Bolder. Ver [Liberação de instituições](#liberação-de-instituições) |
| `REGISTRATION_APPROVAL_EMAIL` | Não | Vazio | Endereço que recebe o aviso de conta nova aguardando liberação, por exemplo `producao@somosbolder.com.br`. Vazio, o aviso só aparece no log do `back` |

O back fica também na rede `frontend`, para o front chamá-lo pelo `BACKEND_INTERNAL_URL`. O front não alcança o Postgres.

Trocar `POSTGRES_PASSWORD` depois do primeiro deploy não muda a senha do banco, porque o Postgres só lê a variável ao criar o volume. A troca exige `ALTER USER` no banco antes do novo deploy.

Cada CD roda uma publicação por vez. A publicação em andamento nunca é interrompida, e só o run mais recente espera na fila. A regra completa está em [Fila de jobs](./docs/tecnico/arquitetura.md#fila-de-jobs).

### Como o deploy acontece

O CD não chama a VPS. O deploy acontece quando a imagem da branch é publicada no GHCR. A VPS confere a cada 5 minutos se a imagem mudou e atualiza o front e o back sozinha. A homologação segue as imagens `develop`, e a produção segue as imagens `main`.

O CD verde não prova o deploy. A versão nova pode levar até 5 minutos para entrar no ar depois do CD.

### Logs

Os logs ficam na VPS, no journal de cada serviço. Para entrar na VPS:

```bash
ssh <usuário do servidor>@<IP do servidor>
```

Para ver o log de um serviço:

```bash
journalctl --user -u desconfia-<dev|prod>-<back|front|nginx|postgres>
```

Use `dev` para a homologação e `prod` para a produção. Por exemplo, `journalctl --user -u desconfia-prod-back` mostra o back de produção. Com `-f`, o log segue ao vivo.

### Homologação

Todo merge na `develop` roda o `cd-staging.yml`. Ele publica as imagens como `desconfia-front:develop`, `desconfia-back:develop` e as mesmas com o sufixo `-<sha curto>`. A VPS pega as imagens `develop` na conferência seguinte. Para publicar de novo sem merge, rode o workflow CD Staging na aba Actions, com a `develop` selecionada.

A homologação abre em https://staging.desconf-ia.com. Os serviços dela na VPS têm o prefixo `desconfia-dev-`.

### Produção

Produção recebe só releases SemVer, publicadas a partir da `main`. Uma release é um PR da `develop` para a `main`. Depois do merge e da tag, rode o workflow CD Production na aba Actions, com a `main` selecionada. Ele publica as imagens como `desconfia-front:main`, `desconfia-back:main` e as mesmas com o sufixo `-<sha curto>`, e falha se for disparado de outra branch. A VPS pega as imagens `main` na conferência seguinte. O passo a passo, quando lançar e o rollback estão em [VERSIONING.md](./docs/VERSIONING.md).

A produção abre em https://desconf-ia.com. Os serviços dela na VPS têm o prefixo `desconfia-prod-`.

### Login com Google

O login com Google fica desligado nos dois ambientes até as três variáveis entrarem no recurso do Coolify. Sem elas, o deploy sobe normalmente e o `/login` e o `/register` mostram só o formulário de e-mail e senha.

Para ligar:

1. No projeto do Google Cloud da conta `producao@somosbolder.com.br`, crie um cliente OAuth do tipo "Aplicativo da Web"
2. Cadastre como URIs de redirecionamento autorizados `https://staging.desconf-ia.com/api/auth/callback/google` e `https://desconf-ia.com/api/auth/callback/google`
3. Nos recursos `desconfia-staging` e `desconfia-production` do Coolify, preencha `AUTH_GOOGLE_ID` e `GOOGLE_CLIENT_ID` com o id do cliente e `AUTH_GOOGLE_SECRET` com o segredo
4. Faça um novo deploy. Os botões "Entrar com Google" e "Cadastrar com Google" aparecem

### E-mail

O back envia e-mail por SMTP com `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` e `EMAIL_FROM`. As cinco variáveis ficam nos recursos `desconfia-staging` e `desconfia-production` do Coolify. A conta de envio é `producao@somosbolder.com.br`. Enquanto a troca no Coolify não acontece, o envio sai de `no-reply@somosbolder.com`, como em [Conta do DesconfIA](./docs/tecnico/stack.md#conta-do-desconfia). O envio está configurado quando o log do serviço `back` no Coolify mostra `SMTP connection verified` depois do deploy.

### Liberação de instituições

Em produção, uma instituição nova só entra no painel depois que a Bolder libera a conta, pela [#382](https://github.com/bolder42/desconfia/issues/382). A homologação continua aberta. A regra vem de `REGISTRATION_REQUIRES_APPROVAL`, que o Compose de produção liga e o de homologação desliga. As contas que já existiam continuam liberadas.

Para receber o aviso por e-mail, preencha `REGISTRATION_APPROVAL_EMAIL` com `producao@somosbolder.com.br` no recurso `desconfia-production` do Coolify e faça um novo deploy. Sem ela, o aviso só aparece no log do serviço `back`, com a mensagem `Account pending approval, and REGISTRATION_APPROVAL_EMAIL is not set`.

Para liberar uma conta:

1. Abra o terminal do serviço `back` no recurso `desconfia-production` do Coolify
2. Rode `npm run institution:approve:prod` para listar as contas que aguardam liberação
3. Rode `npm run institution:approve:prod -- <e-mail>` com o e-mail da conta. O aviso por e-mail já traz o comando pronto
4. O comando responde `Conta liberada` e a instituição recebe um e-mail com o link do login

Uma conta que não é de cliente pode ficar pendente. Ela não entra no painel, então não cria links de convite e não recebe eventos.
