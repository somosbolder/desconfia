# back

NestJS API for the institutional dashboard, epic #267. It runs behind nginx at `/api/v1` and stores data in Postgres through TypeORM.

## Layout

- `src/core/`: config, database, logger, health and the global JWT guard. Modules from the epic go in `src/modules/<name>/`
- `src/modules/users`, `auth` and `consent`: institution account, password login, e-mail confirmation and reset, JWT and terms acceptance, from #271. Google login, which checks the Google ID token, from #341
- `src/modules/invite-links`: the institution's invite links, from #272, and the public `POST /invite-links/claim`, which writes the signed `gp_invite` cookie after the measurement consent
- `src/modules/events`: `POST /events`, the public (`@Public()`), idempotent ingestion of game events, from #312. The zod schema in `game-event-body.schema.ts` is the event contract
- `src/modules/dashboard`: `GET /dashboard/metrics`, the dashboard indicators computed in Postgres, from #274, and `GET /dashboard/benchmark`, the institution's attempts next to every player's, from #388. The benchmark's overall side is the only query without the institution filter, and it returns only counts. The denominators are in `docs/tecnico/indicadores-do-dashboard.md`
- `src/modules/dashboard/dashboard-recommendations.ts`: the training recommendations of `GET /dashboard/metrics`, fixed rules over the aggregate rates of each challenge, from #278. The rules and thresholds are in `docs/tecnico/recomendacoes-de-capacitacao.md`
- `src/modules/auth/services/account-approval.service.ts`: with `REGISTRATION_REQUIRES_APPROVAL` on, a new institution account starts with `isApproved = false`, login answers `403 account_pending_approval`, and the Bolder gets an e-mail. From #382
- `src/scripts/`: commands run in the container, outside the HTTP app. `approve-institution.ts` lists the pending accounts or releases one: `npm run institution:approve:prod -- <e-mail>` in staging and production, `npm run institution:approve -- <e-mail>` in development
- `src/core/email/`: SMTP through nodemailer when `SMTP_HOST` is set, otherwise a mock that only logs. In development the mock logs the confirmation and reset links
- `src/core/database/migrations/`: versioned migrations. `synchronize` stays off, so every schema change is a migration
- The migrations up to `1780000000014` are the gameplate ones at `e6a9165c`, copied byte for byte. Never edit them. Biome skips them in `biome.json`. A schema change is a new migration with a later timestamp, listed in `V1_MIGRATIONS` in `test/core/database/migration-files.ts`
- `test/`: Jest specs, mirroring `src/`

## Rules

- Validate a body with zod through `ZodBodyPipe`. The global `ValidationPipe` only checks class-validator DTOs
- A rate-limited route uses a guard that extends `ThrottlerGuard`, as `EventsThrottlerGuard` does. `ThrottlerModule` only limits routes with such a guard
- Read every environment variable through `ConfigService`. A new variable goes into the zod schema, `.env.example` and the compose files
- Every route needs an access token unless it is marked `@Public()`
- An institutional route reads the institution with `@CurrentInstitutionSlug()`, never from the request. `InstitutionScopeGuard` answers 403 to any `institutionSlug` that is not the caller's
- Tests never touch a real database. Override `DatabaseModule` and the repositories, as `test/app.e2e.spec.ts` does. The exceptions are the three `*.integration.spec.ts`: `test/core/database/migrations`, `test/modules/dashboard/dashboard-metrics` and `test/e2e/two-institutions`. They run only when `TEST_DATABASE_URL` is set. The first wipes that database. The second creates and drops `<database>_dashboard` next to it, and the third `<database>_e2e`, so point it at a throwaway server. All three refuse a database whose name does not end in `_test`
- `test/e2e/two-institutions.integration.spec.ts` runs the whole back over HTTP for two institutions, from registration to the dashboard (#279). It checks tenancy on every institutional route, tampered invite links, resent events, the cards of a known base and what the logs carry
- The request logs redact cookies, tokens and the client IP headers `x-forwarded-for` and `x-real-ip`. A log line never carries a player id, a session id, an event body or text an institution typed
- Every entity goes into `entities` in `src/core/database/data-source.ts`. A schema change is an entity change plus a migration, and the integration spec fails if the two drift apart
- Delete an account only through `UserService.delete`. It removes the institution's `game_event` rows in the same transaction, which no foreign key does
- The tables, their columns and retention are in `docs/tecnico/dicionario-de-dados.md`. A schema change updates it in the same PR
- The plan for what comes from the gameplate is in `docs/tecnico/esquema-dashboard-institucional.md`, from PR #320

## Deploy

- In staging and production the container runs `npm run migration:run:prod` before `node dist/main.js`, so every pending migration runs on deploy. A migration that fails stops the back from starting. Keep each migration safe to run against the data already in production
- The image is `ghcr.io/somosbolder/desconfia-back`, built by the CD workflows. The Compose files and the variables are in `docs/tecnico/deploy.md`

## Commands

- `make db-migrate`, `make db-migrate-create NAME=...`, `make db-migrate-revert`
- `npm run test --workspace back`, `npm run typecheck --workspace back`, `npm run lint --workspace back`
