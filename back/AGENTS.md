# back

NestJS API for the institutional dashboard, epic #267. It runs behind nginx at `/api/v1` and stores data in Postgres through TypeORM.

## Layout

- `src/core/`: config, database, logger and health. Modules from the epic go in `src/modules/<name>/`
- `src/core/database/migrations/`: versioned migrations. `synchronize` stays off, so every schema change is a migration
- `test/`: Jest specs, mirroring `src/`

## Rules

- Read every environment variable through `ConfigService`. A new variable goes into the zod schema, `.env.example` and the compose files
- Tests never touch a real database. Override `DatabaseModule` and the repositories, as `test/app.e2e.spec.ts` does
- The plan for what comes from the gameplate is in `docs/tecnico/esquema-dashboard-institucional.md`, from PR #320

## Commands

- `make db-migrate`, `make db-migrate-create NAME=...`, `make db-migrate-revert`
- `npm run test --workspace back`, `npm run typecheck --workspace back`, `npm run lint --workspace back`
