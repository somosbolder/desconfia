# Deploy

Os workflows de CD publicam a imagem do front em `ghcr.io/bolder42/desconfia-front` e a do back em `ghcr.io/bolder42/desconfia-back`. As duas imagens saem no mesmo job, uma depois da outra, para que um runner próprio pequeno, escolhido pela variable `RUNNER_LABELS`, nunca construa duas ao mesmo tempo. Cada pacote guarda o cache do build nas tags `buildcache-staging` e `buildcache-production`. Apagar essas tags só deixa o próximo build mais lento. O job de build não tem limite de tempo próprio. Um build sem cache, depois de mudar dependências ou um Dockerfile, pode passar de 30 minutos entre as duas imagens e a gravação do cache. Se o job cai durante o `exporting cache to registry`, o cache não é gravado e o run seguinte também começa sem cache. A chave do PostHog entra no build pelas variables `NEXT_PUBLIC_POSTHOG_KEY` e `NEXT_PUBLIC_POSTHOG_HOST` do repositório, em Settings, Secrets and variables, Actions. Sem elas, a imagem sai sem PostHog.

Os Compose de homologação e produção sobem cinco serviços: `cloudflared`, `nginx`, `front`, `back` e `postgres`. O nginx manda `/api/v1/` para o back e o resto para o front. Ele não espera o back para subir. Se o back cair, o jogo continua no ar e `/api/v1/` responde 502 até o back voltar.

O back roda as migrations pendentes toda vez que o container sobe, antes de abrir a porta. Não existe passo manual de migration no deploy. Se uma migration falha, o container sai com erro e o health check não passa. O erro aparece no log do serviço `back`, como mostra [Logs](#logs).

O health check do back chama `/api/v1/health` a cada 10 segundos, com 60 segundos de tolerância no início para as migrations. O do Postgres usa `pg_isready`. O Postgres não publica porta e só o back fala com ele, pela rede `backend`. Os dados ficam no volume `postgres_data`. Backup e restauração estão em [backup-postgres.md](./backup-postgres.md).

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

Cada CD roda uma publicação por vez. A publicação em andamento nunca é interrompida, e só o run mais recente espera na fila. A regra completa está em [Fila de jobs](./arquitetura.md#fila-de-jobs).

## Como o deploy acontece

O CD não chama a VPS. O deploy acontece quando a imagem da branch é publicada no GHCR. A VPS confere a cada 5 minutos se a imagem mudou e atualiza o front e o back sozinha. A homologação segue as imagens `develop`, e a produção segue as imagens `main`.

O CD verde não prova o deploy. A versão nova pode levar até 5 minutos para entrar no ar depois do CD.

## Logs

Os logs ficam na VPS, no journal de cada serviço. Para entrar na VPS:

```bash
ssh <usuário do servidor>@<IP do servidor>
```

Para ver o log de um serviço:

```bash
journalctl --user -u desconfia-<dev|prod>-<back|front|nginx|postgres>
```

Use `dev` para a homologação e `prod` para a produção. Por exemplo, `journalctl --user -u desconfia-prod-back` mostra o back de produção. Com `-f`, o log segue ao vivo.

## Homologação

Todo merge na `develop` roda o `cd-staging.yml`. Ele publica as imagens como `desconfia-front:develop`, `desconfia-back:develop` e as mesmas com o sufixo `-<sha curto>`. A VPS pega as imagens `develop` na conferência seguinte. Para publicar de novo sem merge, rode o workflow CD Staging na aba Actions, com a `develop` selecionada.

A homologação abre em https://staging.desconf-ia.com. Os serviços dela na VPS têm o prefixo `desconfia-dev-`.

## Produção

Produção recebe só releases SemVer, publicadas a partir da `main`. Uma release é um PR da `develop` para a `main`. Depois do merge e da tag, rode o workflow CD Production na aba Actions, com a `main` selecionada. Ele publica as imagens como `desconfia-front:main`, `desconfia-back:main` e as mesmas com o sufixo `-<sha curto>`, e falha se for disparado de outra branch. A VPS pega as imagens `main` na conferência seguinte. O passo a passo, quando lançar e o rollback estão em [VERSIONING.md](../VERSIONING.md).

A produção abre em https://desconf-ia.com. Os serviços dela na VPS têm o prefixo `desconfia-prod-`.

## Login com Google

O login com Google fica desligado nos dois ambientes até as três variáveis entrarem no recurso do Coolify. Sem elas, o deploy sobe normalmente e o `/login` e o `/register` mostram só o formulário de e-mail e senha.

Para ligar:

1. No projeto do Google Cloud da conta `producao@somosbolder.com.br`, crie um cliente OAuth do tipo "Aplicativo da Web"
2. Cadastre como URIs de redirecionamento autorizados `https://staging.desconf-ia.com/api/auth/callback/google` e `https://desconf-ia.com/api/auth/callback/google`
3. Nos recursos `desconfia-staging` e `desconfia-production` do Coolify, preencha `AUTH_GOOGLE_ID` e `GOOGLE_CLIENT_ID` com o id do cliente e `AUTH_GOOGLE_SECRET` com o segredo
4. Faça um novo deploy. Os botões "Entrar com Google" e "Cadastrar com Google" aparecem

## E-mail

O back envia e-mail por SMTP com `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` e `EMAIL_FROM`. As cinco variáveis ficam nos recursos `desconfia-staging` e `desconfia-production` do Coolify. A conta de envio é `producao@somosbolder.com.br`. Enquanto a troca no Coolify não acontece, o envio sai de `no-reply@somosbolder.com`, como em [Conta do DesconfIA](./stack.md#conta-do-desconfia). O envio está configurado quando o log do serviço `back` no Coolify mostra `SMTP connection verified` depois do deploy.

## Liberação de instituições

Em produção, uma instituição nova só entra no painel depois que a Bolder libera a conta, pela [#382](https://github.com/bolder42/desconfia/issues/382). A homologação continua aberta. A regra vem de `REGISTRATION_REQUIRES_APPROVAL`, que o Compose de produção liga e o de homologação desliga. As contas que já existiam continuam liberadas.

Para receber o aviso por e-mail, preencha `REGISTRATION_APPROVAL_EMAIL` com `producao@somosbolder.com.br` no recurso `desconfia-production` do Coolify e faça um novo deploy. Sem ela, o aviso só aparece no log do serviço `back`, com a mensagem `Account pending approval, and REGISTRATION_APPROVAL_EMAIL is not set`.

Para liberar uma conta:

1. Abra o terminal do serviço `back` no recurso `desconfia-production` do Coolify
2. Rode `npm run institution:approve:prod` para listar as contas que aguardam liberação
3. Rode `npm run institution:approve:prod -- <e-mail>` com o e-mail da conta. O aviso por e-mail já traz o comando pronto
4. O comando responde `Conta liberada` e a instituição recebe um e-mail com o link do login

Uma conta que não é de cliente pode ficar pendente. Ela não entra no painel, então não cria links de convite e não recebe eventos.
