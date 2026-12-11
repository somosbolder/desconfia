import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { GameEvent } from "../analytics/game-event.entity";
import { DashboardController } from "./dashboard.controller";
import { DashboardBenchmarkService } from "./dashboard-benchmark.service";
import { DashboardMetricsService } from "./dashboard-metrics.service";

@Module({
  imports: [TypeOrmModule.forFeature([GameEvent])],
  controllers: [DashboardController],
  providers: [DashboardMetricsService, DashboardBenchmarkService],
})
export class DashboardModule {}
