# Ambiente local

Este guia sobe o DesconfIA na máquina local. Ele também descreve os testes no navegador e as verificações do CI.

## Primeiro dia

1. Peça acesso à organização bolder42 no GitHub, ao [ISS Board](https://github.com/orgs/bolder42/projects/14) e à pasta [[ISS-26] Projeto](https://drive.google.com/drive/folders/13850f5pNERkl7qYHxY5s2c-GEnI-_vfz) no Drive
2. Suba o jogo com os passos de [Rodar com Docker](#rodar-com-docker) e clique em Jogar em http://localhost
3. Rode `npm ci` na raiz
4. Leia a seção [Por onde começar](../INDEX.md#por-onde-começar) do INDEX e o [CONTRIBUTING](../CONTRIBUTING.md)
5. Pegue no board um card com a label `good first issue` e abra o primeiro PR para a `develop`, a branch de trabalho, seguindo o CONTRIBUTING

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
- Com `REGISTRATION_REQUIRES_APPROVAL=true`, a conta nova nasce pendente, pelo `/register` ou pelo Google. O login da conta pendente mostra no `/login` que a conta aguarda a liberação da Bolder. O endereço de `REGISTRATION_APPROVAL_EMAIL` recebe um aviso quando a conta pendente confirma o e-mail ou entra pelo Google pela primeira vez. Em desenvolvimento a variável fica desligada. Para testar, ligue a variável no `.env` e libere a conta com `make development-shell-back` e `npm run institution:approve -- <e-mail>`. A seção [Liberação de instituições](./deploy.md#liberação-de-instituições) tem o passo a passo de produção
- O login só entra depois da confirmação. Com a senha certa e o e-mail sem confirmar, o `/login` oferece reenviar o link. O `/login` também avisa quando o back recusa por excesso de tentativas e quando o back está fora do ar, em vez de dizer que a senha está errada. Trocar a senha pelo reset também confirma o e-mail
- "Esqueci a senha", no `/login`, abre `/forgot-password`. O back manda por e-mail um link para `/reset-password`, que vale uma vez e expira em `PASSWORD_RESET_EXPIRATION_MINUTES`. Uma sessão aberta antes da troca de senha continua até o token expirar. A resposta é a mesma para um e-mail sem conta
- Sem `SMTP_HOST`, nenhum e-mail sai. Em desenvolvimento, o link aparece no log do back: `make development-logs`, procure por `[MockEmail]`
- O resumo em `/institution` mostra jogadores, sessões, conclusão da fase, retry por desafio, um funil por fase, a luta contra o chefe e os tokens de IA, com filtros de período e grupo. Ele lê `GET /api/v1/dashboard/metrics` pelo BFF `/api/institution/dashboard/metrics`, nunca o PostHog. Um recorte com menos de 10 jogadores aparece como "amostra insuficiente". A seção "Tentativas: sua instituição e o geral" compara as tentativas por desafio com as de todas as pessoas que jogaram, por `GET /api/v1/dashboard/benchmark`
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

O jogo grava cada evento no back com `POST /api/v1/events`, sem login. O contrato e os cookies que o back lê estão na seção Ingestão de eventos do [esquema do dashboard](./esquema-dashboard-institucional.md#ingestão-de-eventos).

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

Para chegar a cada ponto sem andar com a Marli pelo mapa, os testes usam o gancho `window.__desconfiaTest`. Ele existe só fora de produção. Veja o gancho de teste em [Arquitetura](./arquitetura.md).

Um erro sem tratamento, um erro no console ou uma resposta 4xx ou 5xx do próprio jogo reprova o teste. A exceção é o 404 do `intro_config.json`, um arquivo opcional que o jogo procura. As chamadas ao PostHog recebem uma resposta falsa, então os testes não geram eventos.

Os testes rodam um de cada vez. O Chromium desenha o jogo com a placa de vídeo, e a suíte leva uns 3 minutos. Sem WebGL, os testes reprovam, porque o jogo cai para o Canvas e perde as luzes. Nos testes, o Chromium decodifica vídeo na CPU, porque decodificar o vídeo de abertura na placa derruba o processo da placa e o WebGL junto. Numa máquina sem placa de vídeo, rode `E2E_SOFTWARE_GL=1 make test-e2e`. Assim o Chromium desenha o jogo em software, a uns 3 quadros por segundo, e a suíte leva bem mais. Não rode duas suítes ao mesmo tempo, porque elas dividem a pasta `front/test-results` e uma apaga os arquivos da outra. Quando um teste falha, o trace fica em `front/test-results`. Para abrir, rode `npx playwright show-trace` com o caminho do `trace.zip`.

## Verificações do CI

O CI roda `typecheck`, `lint`, `build` e `test` em todo PR, nessa ordem, nos runners do GitHub descritos em [Runner do CI](./arquitetura.md#runner-do-ci). O PR só entra com o CI verde.

Dois checks rodam junto. O `Branch policy` confere o nome da branch e a base do PR. O `Docs policy` falha quando o PR muda código sem mudar a documentação, como explica a seção [Documentação no PR](../CONTRIBUTING.md#documentação-no-pr) do CONTRIBUTING.

Um push novo no PR cancela os checks que ainda rodam para o push anterior. Para mandar os jobs a outro runner, veja [Trocar de runner](./arquitetura.md#trocar-de-runner).

O Husky roda `typecheck` e Biome no commit, e `lint` e `test` no push. O push falha se algum deles falhar.
