# Backup e restauração do Postgres

O Postgres de homologação e o de produção rodam como serviço `postgres` dos Compose `compose.staging.yaml` e `compose.production.yaml`, nos recursos `desconfia-staging` e `desconfia-production` do Coolify. Os dados ficam no volume `postgres_data` de cada recurso. Este documento mostra como tirar um backup, como restaurar e como foi o teste com dados fictícios.

Os comandos rodam como root na VPS. Cada dump tem dados pessoais, como os e-mails das instituições. Ele fica só na VPS, com permissão `600`, e nunca entra no repositório nem num chat.

## Achar o container

O Coolify dá a cada container o nome do serviço seguido do UUID do recurso. O UUID aparece na URL do recurso no Coolify.

```bash
docker ps --format '{{.Names}}' | grep '^postgres-'
PG=postgres-<uuid do recurso>
```

Confira o banco antes de seguir:

```bash
docker exec "$PG" psql -U desconfia -d desconfia -c 'SELECT count(*) FROM migrations;'
```

Se o recurso usa outro `POSTGRES_USER` ou `POSTGRES_DB`, troque `desconfia` nos comandos.

## Backup

```bash
mkdir -p /root/backups/desconfia
umask 077
docker exec "$PG" pg_dump -U desconfia -d desconfia -Fc \
  > /root/backups/desconfia/staging-$(date +%Y%m%d-%H%M).dump
```

Troque `staging` por `production` no nome do arquivo quando o container for o da produção. O formato `-Fc` é o comprimido do `pg_restore`. O backup roda com o back no ar.

## Conferir um backup

Restaure numa cópia, no mesmo container, sem tocar no banco do back:

```bash
DUMP=/root/backups/desconfia/<arquivo>.dump
docker exec "$PG" createdb -U desconfia desconfia_restore
docker exec -i "$PG" pg_restore -U desconfia -d desconfia_restore \
  --no-owner --exit-on-error < "$DUMP"
docker exec "$PG" psql -U desconfia -d desconfia_restore -c \
  'SELECT (SELECT count(*) FROM "user") AS users,
          (SELECT count(*) FROM invite_link) AS invite_links,
          (SELECT count(*) FROM game_event) AS game_events,
          (SELECT count(*) FROM migrations) AS migrations;'
docker exec "$PG" dropdb -U desconfia desconfia_restore
```

As contagens precisam bater com as do banco `desconfia` no momento do backup.

## Restaurar

A restauração apaga o conteúdo atual do banco e põe o do dump no lugar.

1. Pare o serviço `back` do recurso no Coolify, para nenhuma escrita entrar no meio
2. Tire um backup do estado atual, como na seção Backup, para poder voltar
3. Restaure:

   ```bash
   docker exec -i "$PG" pg_restore -U desconfia -d desconfia \
     --clean --if-exists --no-owner --exit-on-error < "$DUMP"
   ```

4. Rode a consulta de contagens da seção anterior no banco `desconfia`
5. Suba o `back` de novo. Ele roda as migrations que o dump ainda não tinha e volta a responder em `/api/v1/health`

Se o volume `postgres_data` se perdeu, faça um deploy do recurso antes. O Postgres cria um banco vazio, o back roda todas as migrations, e o passo 3 sobrescreve as tabelas com as do dump.

## Teste com dados fictícios

Em 23/11/2026 o procedimento rodou numa máquina de desenvolvimento, com o `compose.staging.yaml`, a imagem do back construída do `back/Dockerfile` e o `postgres:16-alpine`. Não rodou no Coolify.

1. O back subiu e rodou as 30 migrations sozinho
2. Entraram um usuário da instituição fictícia `empresa-ficticia`, dois links de convite e 50 eventos de jogo
3. O backup gerou um dump de 29 KB
4. A cópia `desconfia_restore` voltou com 1 usuário, 2 links, 50 eventos e 30 migrations
5. Com o back parado, os 50 eventos foram apagados do banco principal e o dump foi restaurado por cima. As contagens voltaram a 1, 2, 50 e 30
6. O back subiu de novo, achou zero migrations pendentes e respondeu `{"status":"ok"}` em `/api/v1/health`

O mesmo teste precisa rodar uma vez na homologação, depois do primeiro deploy com o back.

## Decisões em aberto

- **Backup agendado.** Hoje o backup é manual. Opções: um cron na VPS que roda o comando da seção Backup e apaga dumps com mais de 7 dias, ou mover o Postgres para um recurso Database do Coolify, que tem backup agendado próprio e envio para S3
- **Cópia fora da VPS.** Um dump que fica só na VPS se perde junto com ela. Opções: um bucket S3 compatível, ou uma cópia periódica para o Drive do projeto
