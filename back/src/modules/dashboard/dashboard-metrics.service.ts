import { Inject, Injectable, Optional } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import type { EntityManager, Repository } from "typeorm";
import { GameEvent } from "../analytics/game-event.entity";
import {
  BOSS_PHASES,
  BOSS_STEP,
  challengesOf,
  DASHBOARD_TIME_ZONE,
  DEFAULT_PHASE,
  MINIMUM_SAMPLE,
} from "./dashboard.constants";
import {
  GROUPS_SQL,
  SAMPLE_SQL,
  STEPS_SQL,
  SUMMARY_SQL,
  TOKENS_SQL,
} from "./dashboard-metrics.sql";
import { resolvePeriod } from "./dashboard-period";
import { recommendTraining } from "./dashboard-recommendations";
import type {
  DashboardBossDto,
  DashboardChallengeDto,
  DashboardFunnelDto,
  DashboardMetricsDto,
  DashboardPhaseDto,
  DashboardTokensDto,
} from "./dto/dashboard-metrics.dto";
import type { DashboardMetricsQueryDto } from "./dto/dashboard-metrics-query.dto";

interface SampleRow {
  players: number;
  sessions: number;
  lastEventAt: Date | null;
}

interface GroupRow {
  groupSlug: string;
  players: number;
}

interface StepRow {
  phase: string;
  step: string;
  started: number;
  completed: number;
  playersWithRetry: number;
  totalRetries: number;
  attempted: number;
  firstTryCorrect: number;
  avgAttempts: number | null;
  medianAttempts: number | null;
  medianDurationMs: number | null;
}

interface SummaryRow {
  startedChallenge: number;
  playersWithRetry: number;
}

interface TokensRow {
  phase: string;
  collectors: number;
  avgCollected: number | null;
  spenders: number;
  avgSpent: number | null;
  fullCost: number;
}

const EMPTY_TOKENS: Omit<TokensRow, "phase"> = {
  collectors: 0,
  avgCollected: null,
  spenders: 0,
  avgSpent: null,
  fullCost: 0,
};

const EMPTY_STEP: Omit<StepRow, "phase" | "step"> = {
  started: 0,
  completed: 0,
  playersWithRetry: 0,
  totalRetries: 0,
  attempted: 0,
  firstTryCorrect: 0,
  avgAttempts: null,
  medianAttempts: null,
  medianDurationMs: null,
};

/** A fraction from 0 to 1, or null when there is no one to divide by. */
function rate(numerator: number, denominator: number): number | null {
  return denominator === 0 ? null : numerator / denominator;
}

function roundMs(value: number | null): number | null {
  return value === null ? null : Math.round(value);
}

function phaseNumber(phase: string): number {
  return Number(phase.slice("level_".length));
}

/** Overrides the minimum sample. Only the SQL integration spec sets it. */
export const DASHBOARD_MINIMUM_SAMPLE = Symbol("DASHBOARD_MINIMUM_SAMPLE");

/**
 * The dashboard indicators of one institution (#274), computed in Postgres
 * from `game_event`. The contract of the response and of each denominator is
 * in docs/tecnico/indicadores-do-dashboard.md.
 */
@Injectable()
export class DashboardMetricsService {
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

  async metrics(
    institutionSlug: string,
    query: DashboardMetricsQueryDto,
    now: Date = new Date(),
  ): Promise<DashboardMetricsDto> {
    const period = resolvePeriod(query, now);
    const group = query.group ?? null;
    const phase = query.phase ?? null;
    const base = [
      institutionSlug,
      period.from,
      period.to,
      DASHBOARD_TIME_ZONE,
      phase,
    ];
    const params = [...base, group];

    // One read-only snapshot, so the sample, the groups and the rates all
    // count the same events even while new ones arrive.
    const [sample, groups, steps, summary, tokenRows] =
      await this.events.manager.transaction(
        "REPEATABLE READ",
        async (manager: EntityManager) => {
          await manager.query("SET TRANSACTION READ ONLY");
          const [sampleRow]: SampleRow[] = await manager.query(
            SAMPLE_SQL,
            params,
          );
          const groupRows: GroupRow[] = await manager.query(GROUPS_SQL, base);
          const stepRows: StepRow[] = await manager.query(STEPS_SQL, params);
          const [summaryRow]: SummaryRow[] = await manager.query(
            SUMMARY_SQL,
            params,
          );
          const tokensRows: TokensRow[] = await manager.query(
            TOKENS_SQL,
            params,
          );
          return [
            sampleRow,
            groupRows,
            stepRows,
            summaryRow,
            tokensRows,
          ] as const;
        },
      );

    const phaseIds = [
      ...new Set([phase ?? DEFAULT_PHASE, ...steps.map((row) => row.phase)]),
    ].sort();
    const stepOf = (phaseId: string, step: string): StepRow => ({
      phase: phaseId,
      step,
      ...EMPTY_STEP,
      ...steps.find((row) => row.phase === phaseId && row.step === step),
    });

    const phases: DashboardPhaseDto[] = phaseIds.map((phaseId) => {
      const row = stepOf(phaseId, "level");
      if (row.started < this.minimumSample) {
        return {
          phase: phaseId,
          started: row.started,
          insufficient: true,
          completed: null,
          completionRate: null,
          medianDurationMs: null,
        };
      }
      return {
        phase: phaseId,
        started: row.started,
        insufficient: false,
        completed: row.completed,
        completionRate: rate(row.completed, row.started),
        medianDurationMs: roundMs(row.medianDurationMs),
      };
    });

    const challenges: DashboardChallengeDto[] = phaseIds.flatMap((phaseId) =>
      challengesOf(phaseId).map(({ id, step }) => {
        const row = stepOf(phaseId, step);
        if (row.started < this.minimumSample) {
          return {
            id,
            step,
            phase: phaseId,
            started: row.started,
            insufficient: true,
            completed: null,
            completionRate: null,
            playersWithRetry: null,
            retryRate: null,
            totalRetries: null,
            avgAttempts: null,
            medianAttempts: null,
            firstTryRate: null,
            medianDurationMs: null,
          };
        }
        return {
          id,
          step,
          phase: phaseId,
          started: row.started,
          insufficient: false,
          completed: row.completed,
          completionRate: rate(row.completed, row.started),
          playersWithRetry: row.playersWithRetry,
          retryRate: rate(row.playersWithRetry, row.started),
          totalRetries: row.totalRetries,
          avgAttempts: row.avgAttempts,
          medianAttempts: row.medianAttempts,
          firstTryRate: rate(row.firstTryCorrect, row.attempted),
          medianDurationMs: roundMs(row.medianDurationMs),
        };
      }),
    );

    const bosses: DashboardBossDto[] = phaseIds
      .filter((phaseId) => BOSS_PHASES.includes(phaseId))
      .map((phaseId) => {
        const row = stepOf(phaseId, BOSS_STEP);
        const hidden = row.started < this.minimumSample;
        return {
          phase: phaseId,
          started: row.started,
          insufficient: hidden,
          completed: hidden ? null : row.completed,
          completionRate: hidden ? null : rate(row.completed, row.started),
          medianAttempts: hidden ? null : row.medianAttempts,
          medianDurationMs: hidden ? null : roundMs(row.medianDurationMs),
        };
      });

    // Who collected and who spent are different players, so each side has
    // its own minimum sample.
    const tokens: DashboardTokensDto[] = phaseIds.map((phaseId) => {
      const row = {
        ...EMPTY_TOKENS,
        ...tokenRows.find((item) => item.phase === phaseId),
      };
      const hideCollected = row.collectors < this.minimumSample;
      const hideSpent = row.spenders < this.minimumSample;
      return {
        phase: phaseId,
        collectors: row.collectors,
        avgCollected: hideCollected ? null : row.avgCollected,
        spenders: row.spenders,
        avgSpent: hideSpent ? null : row.avgSpent,
        fullCost: hideSpent ? null : row.fullCost,
        fullCostRate: hideSpent ? null : rate(row.fullCost, row.spenders),
      };
    });

    // A step that fewer than the minimum started hides who completed it, as
    // `phases` and `challenges` do.
    const completedOf = (row: StepRow): number | null =>
      row.started < this.minimumSample ? null : row.completed;
    const funnels: DashboardFunnelDto[] = phaseIds.map((phaseId) => {
      const n = phaseNumber(phaseId);
      const level = stepOf(phaseId, "level");
      return {
        phase: phaseId,
        steps: [
          {
            id: `${phaseId}:start`,
            label: `Início da Fase ${n}`,
            players: level.started,
          },
          ...challengesOf(phaseId).map(({ id, step, name }) => ({
            id,
            label: name,
            // Decided with the PO on 19/11: each challenge step counts who completed it.
            players: completedOf(stepOf(phaseId, step)),
          })),
          {
            id: `${phaseId}:complete`,
            label: `Conclusão da Fase ${n}`,
            players: completedOf(level),
          },
        ],
      };
    });

    // Below the minimum sample, the response keeps only how many players and
    // sessions there are. Any rate, funnel or per-challenge number of fewer
    // than 10 people could point at one person, and the epic asks to hide
    // those segments, not only to flag them. The front never gets them.
    const insufficient = sample.players < this.minimumSample;

    return {
      institutionSlug,
      filters: { from: period.from, to: period.to, group, phase },
      generatedAt: now.toISOString(),
      lastEventAt: sample.lastEventAt
        ? new Date(sample.lastEventAt).toISOString()
        : null,
      sample: {
        players: sample.players,
        sessions: sample.sessions,
        insufficient,
        minimum: this.minimumSample,
      },
      summary: {
        uniquePlayers: sample.players,
        sessions: sample.sessions,
        playersWithRetry: insufficient ? null : summary.playersWithRetry,
        playersWithRetryRate: insufficient
          ? null
          : rate(summary.playersWithRetry, summary.startedChallenge),
      },
      phases: insufficient ? [] : phases,
      challenges: insufficient ? [] : challenges,
      funnels: insufficient ? [] : funnels,
      bosses: insufficient ? [] : bosses,
      tokens: insufficient ? [] : tokens,
      groups: groups.map((row) => ({
        groupSlug: row.groupSlug,
        players: row.players,
        insufficient: row.players < this.minimumSample,
      })),
      // Rules over the aggregate rates of each challenge, never a player (#278).
      recommendations: insufficient ? [] : recommendTraining(challenges),
    };
  }
}
