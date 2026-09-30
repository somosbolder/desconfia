import { DataSource } from "typeorm";
import { GameEvent } from "../../modules/analytics/game-event.entity";
import { MagicLinkToken } from "../../modules/auth/entities/magic-link-token.entity";
import { RefreshToken } from "../../modules/auth/entities/refresh-token.entity";
import { Badge } from "../../modules/badges/badge.entity";
import { User } from "../../modules/users/user.entity";

const isProduction = process.env.NODE_ENV === "production";

export const AppDataSource = new DataSource({
  type: "postgres",
  url: process.env.DATABASE_URL,
  entities: [User, Badge, GameEvent, MagicLinkToken, RefreshToken],
  migrations: isProduction
    ? ["dist/core/database/migrations/*.js"]
    : ["src/core/database/migrations/*.ts"],
  migrationsTableName: "migrations",
  synchronize: false,
});
