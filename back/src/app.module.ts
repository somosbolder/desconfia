import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { ScheduleModule } from "@nestjs/schedule";
import { ThrottlerModule } from "@nestjs/throttler";
import { ConfigModule } from "./core/config/config.module";
import { DatabaseModule } from "./core/database/database.module";
import { GlobalJwtGuardProvider } from "./core/guards/global-jwt.guard";
import { HealthModule } from "./core/health/health.module";
import { LoggerModule } from "./core/logger/logger.module";
import { AuthModule } from "./modules/auth/auth.module";
import { InstitutionScopeGuard } from "./modules/auth/guards/institution-scope.guard";
import { RolesGuard } from "./modules/auth/guards/roles.guard";
import { ConsentModule } from "./modules/consent/consent.module";
import { DashboardModule } from "./modules/dashboard/dashboard.module";
import { EventsModule } from "./modules/events/events.module";
import { InviteLinksModule } from "./modules/invite-links/invite-links.module";
import { UsersModule } from "./modules/users/users.module";

@Module({
  imports: [
    LoggerModule,
    ConfigModule,
    DatabaseModule,
    UsersModule,
    ConsentModule,
    AuthModule,
    DashboardModule,
    HealthModule,
    ScheduleModule.forRoot(),
    EventsModule,
    InviteLinksModule,
    // Storage for the rate limits. Only routes with a throttler guard are
    // limited: the auth e-mail routes, POST /invite-links/claim, and
    // POST /events, which sets its own limits in EventsThrottlerGuard.
    ThrottlerModule.forRoot({
      throttlers: [
        {
          ttl: 60000,
          limit: 100,
        },
      ],
    }),
  ],
  // Global guards run in this order: a valid access token unless the route
  // is @Public(), then @Roles(), then the institution tenancy check.
  providers: [
    GlobalJwtGuardProvider,
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: InstitutionScopeGuard },
  ],
})
export class AppModule {}
