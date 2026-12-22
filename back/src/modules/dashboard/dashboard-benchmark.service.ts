import { Inject, Injectable, Optional } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import type { EntityManager, Repository } from "typeorm";
import { GameEvent } from "../analytics/game-event.entity";
import {
  challengesOf,
  DASHBOARD_TIME_ZONE,
  DEFAULT_PHASE,
  MINIMUM_SAMPLE,
} from "./dashboard.constants";
import { DASHBOARD_MINIMUM_SAMPLE } from "./dashboard-metrics.service";
import {
  BENCHMARK_INSTITUTION_STEPS_SQL,
  BENCHMARK_OVERALL_SAMPLE_SQL,
  BENCHMARK_OVERALL_STEPS_SQL,
  SAMPLE_SQL,
} from "./dashboard-metrics.sql";
import { resolvePeriod } from "./dashboard-period";
import {
  ATTEMPT_BUCKETS,
  type DashboardBenchmarkChallengeDto,
  type DashboardBenchmarkDto,
  type DashboardBenchmarkSideDto,
} from "./dto/dashboard-benchmark.dto";
import type { DashboardMetricsQueryDto } from "./dto/dashboard-metrics-query.dto";

interface BenchmarkStepRow {
  phase: string;
  step: string;
  started: number;
  outsideStarted: number;
  attempted: number;
  firstTryCorrect: number;
  playersWithRetry: number;
  attempts1: number;
  attempts2: number;
  attempts3: number;
  attempts4: number;
}

interface OverallSampleRow {
  players: number;
  outsidePlayers: number;
}

const EMPTY_ROW: Omit<BenchmarkStepRow, "phase" | "step"> = {
  started: 0,
  outsideStarted: 0,
  attempted: 0,
  firstTryCorrect: 0,
  playersWithRetry: 0,
  attempts1: 0,
  attempts2: 0,
  attempts3: 0,
  attempts4: 0,
};

function rate(numerator: number, denominator: number): number | null {
  return denominator === 0 ? null : numerator / denominator;
}

/** A side whose numbers stay in the back. */
function hidden(started: number | null): DashboardBenchmarkSideDto {
  return {
    started,
    insufficient: true,
    attempted: null,
    firstTryCorrect: null,
    firstTryRate: null,
    playersWithRetry: null,
    retryRate: null,
    distribution: [],
  };
}

function shown(row: BenchmarkStepRow): DashboardBenchmarkSideDto {
  const counts = [row.attempts1, row.attempts2, row.attempts3, row.attempts4];
  return {
    started: row.started,
    insufficient: false,
    attempted: row.attempted,
    firstTryCorrect: row.firstTryCorrect,
    firstTryRate: rate(row.firstTryCorrect, row.attempted),
    playersWithRetry: row.playersWithRetry,
    retryRate: rate(row.playersWithRetry, row.started),
    distribution: ATTEMPT_BUCKETS.map((attempts, index) => ({
      attempts,
      players: counts[index],
      rate: rate(counts[index], row.attempted),
    })),
  };
}

/**
 * Compares the attempts of one institution with those of every player of the
 * DesconfIA, per challenge (#388). Retry follows `GET /dashboard/metrics`:
 * a player retried a challenge with 2 or more `progression_attempt` rows in
 * it. The rules of the minimum sample are in
 * docs/tecnico/indicadores-do-dashboard.md, section Comparação com o geral.
 */
@Injectable()
export class DashboardBenchmarkService {
  private readonly minimumSample: number;

  constructor(
    @InjectRepository(GameEvent)
    private readonly events: Repository<GameEvent>,
    @Optional()
    @Inject(DASHBOARD_MINIMUM_SAMPLE)
    minimumSample?: number,
  ) {
    this.minimumSample = minimumSample ?? MINIMUM_SAMPLE;
  }

  async benchmark(
    institutionSlug: string,
    query: DashboardMetricsQueryDto,
    now: Date = new Date(),
  ): Promise<DashboardBenchmarkDto> {
    const period = resolvePeriod(query, now);
    const group = query.group ?? null;
    const phase = query.phase ?? null;
    const overallParams = [
      institutionSlug,
      period.from,
      period.to,
      DASHBOARD_TIME_ZONE,
      phase,
    ];
    const institutionParams = [...overallParams, group];

    // One read-only snapshot, so both sides count the same events.
    const [sample, institutionRows, overallSample, overallRows] =
      await this.events.manager.transaction(
        "REPEATABLE READ",
        async (manager: EntityManager) => {
          await manager.query("SET TRANSACTION READ ONLY");
          const [sampleRow]: { players: number }[] = await manager.query(
            SAMPLE_SQL,
            institutionParams,
          );
          const institutionStepRows: BenchmarkStepRow[] = await manager.query(
            BENCHMARK_INSTITUTION_STEPS_SQL,
            institutionParams,
          );
          const [overallSampleRow]: OverallSampleRow[] = await manager.query(
            BENCHMARK_OVERALL_SAMPLE_SQL,
            overallParams,
          );
          const overallStepRows: BenchmarkStepRow[] = await manager.query(
            BENCHMARK_OVERALL_STEPS_SQL,
            overallParams,
          );
          return [
            sampleRow,
            institutionStepRows,
            overallSampleRow,
            overallStepRows,
          ] as const;
        },
      );

    const min = this.minimumSample;
    const institutionInsufficient = sample.players < min;
    // The overall side needs the minimum both in total and outside the
    // institution. Otherwise subtracting the institution's own numbers would
    // give away the numbers of fewer than 10 other people.
    const overallInsufficient =
      overallSample.players < min || overallSample.outsidePlayers < min;

    const rowOf = (
      rows: BenchmarkStepRow[],
      phaseId: string,
      step: string,
    ): BenchmarkStepRow => ({
      phase: phaseId,
      step,
      ...EMPTY_ROW,
      ...rows.find((row) => row.phase === phaseId && row.step === step),
    });

    const phaseIds = [
      ...new Set([
        phase ?? DEFAULT_PHASE,
        ...institutionRows.map((row) => row.phase),
      ]),
    ].sort();

    const challenges: DashboardBenchmarkChallengeDto[] = phaseIds.flatMap(
      (phaseId) =>
        challengesOf(phaseId).map(({ id, step }) => {
          const own = rowOf(institutionRows, phaseId, step);
          const all = rowOf(overallRows, phaseId, step);
          const institution = institutionInsufficient
            ? hidden(null)
            : own.started < min
              ? hidden(own.started)
              : shown(own);
          const overall =
            overallInsufficient || all.started < min || all.outsideStarted < min
              ? hidden(null)
              : shown(all);
          return { id, step, phase: phaseId, institution, overall };
        }),
    );

    return {
      filters: { from: period.from, to: period.to, group, phase },
      generatedAt: now.toISOString(),
      minimum: min,
      institution: {
        players: sample.players,
        insufficient: institutionInsufficient,
      },
      overall: {
        players: overallInsufficient ? null : overallSample.players,
        insufficient: overallInsufficient,
      },
      challenges,
    };
  }
}
