import { DataSource } from "typeorm";
import { GameEvent } from "../../modules/analytics/game-event.entity";
import { MagicLinkToken } from "../../modules/auth/entities/magic-link-token.entity";
import { RefreshToken } from "../../modules/auth/entities/refresh-token.entity";
import { UserConsent } from "../../modules/consent/user-consent.entity";
import { InviteLink } from "../../modules/invite-links/invite-link.entity";
import { User } from "../../modules/users/user.entity";

const isProduction = process.env.NODE_ENV === "production";

// The schema the migrations must produce. The Nest app registers the same
// entities through autoLoadEntities in database.module.ts, once a module
// imports them with TypeOrmModule.forFeature.
export const entities = [
  User,
  UserConsent,
  MagicLinkToken,
  RefreshToken,
  InviteLink,
  GameEvent,
];

// Used by the TypeORM CLI to run migrations.
export const AppDataSource = new DataSource({
  type: "postgres",
  url: process.env.DATABASE_URL,
  entities,
  migrations: isProduction
    ? ["dist/core/database/migrations/*.js"]
    : ["src/core/database/migrations/*.ts"],
  migrationsTableName: "migrations",
  migrationsTransactionMode: "each",
  synchronize: false,
});
