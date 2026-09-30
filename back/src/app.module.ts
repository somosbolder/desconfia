import { Module } from "@nestjs/common";
import { EventEmitterModule } from "@nestjs/event-emitter";
import { ThrottlerModule } from "@nestjs/throttler";
import { ConfigModule } from "./core/config/config.module";
import { DatabaseModule } from "./core/database/database.module";
import { HealthModule } from "./core/health/health.module";
import { LoggerModule } from "./core/logger/logger.module";
import { AnalyticsModule } from "./modules/analytics/analytics.module";
import { BadgesModule } from "./modules/badges/badges.module";
import { GameModule } from "./modules/game/game.module";
import { PostHogModule } from "./modules/posthog/posthog.module";

@Module({
  imports: [
    LoggerModule,
    EventEmitterModule.forRoot(),
    ConfigModule,
    DatabaseModule,
    PostHogModule,
    GameModule,
    BadgesModule,
    AnalyticsModule,
    HealthModule,
    ThrottlerModule.forRoot({
      throttlers: [
        {
          ttl: 60000,
          limit: 100,
        },
      ],
    }),
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
