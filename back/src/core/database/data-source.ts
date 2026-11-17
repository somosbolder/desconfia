import { DataSource } from "typeorm";

const isProduction = process.env.NODE_ENV === "production";

// Used by the TypeORM CLI to run migrations. The Nest app registers
// entities through autoLoadEntities in database.module.ts.
export const AppDataSource = new DataSource({
  type: "postgres",
  url: process.env.DATABASE_URL,
  entities: [],
  migrations: isProduction
    ? ["dist/core/database/migrations/*.js"]
    : ["src/core/database/migrations/*.ts"],
  migrationsTableName: "migrations",
  migrationsTransactionMode: "each",
  synchronize: false,
});
