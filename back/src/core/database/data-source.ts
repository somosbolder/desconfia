import { DataSource } from "typeorm";
import { GameEvent } from "../../modules/analytics/game-event.entity";
import { Badge } from "../../modules/badges/badge.entity";

const isProduction = process.env.NODE_ENV === "production";

export const AppDataSource = new DataSource({
  type: "postgres",
  url: process.env.DATABASE_URL,
  entities: [Badge, GameEvent],
  migrations: isProduction
    ? ["dist/core/database/migrations/*.js"]
    : ["src/core/database/migrations/*.ts"],
  migrationsTableName: "migrations",
  migrationsTransactionMode: "each",
  synchronize: false,
});
