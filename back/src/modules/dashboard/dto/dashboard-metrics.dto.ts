import { ApiProperty } from "@nestjs/swagger";
import {
  CHALLENGE_IDS,
  CHALLENGE_STEPS,
  type ChallengeId,
  type ChallengeStep,
  MINIMUM_SAMPLE,
} from "../dashboard.constants";

// Response of GET /dashboard/metrics, as fixed in the dashboard contract
// shared by #274 and #277. Rates are fractions from 0 to 1, or null when the
// denominator is 0. Every player count is of unique players, never of
// attempts or events.

export class DashboardFiltersDto {
  @ApiProperty({ example: "2026-10-20" })
  from!: string;

  @ApiProperty({ example: "2026-11-18" })
  to!: string;

  @ApiProperty({ type: String, nullable: true, example: "equipe-1" })
  group!: string | null;

  @ApiProperty({ type: String, nullable: true, example: "level_01" })
  phase!: string | null;
}

export class DashboardSampleDto {
  @ApiProperty({ description: "Unique players in the scope" })
  players!: number;

  @ApiProperty({ description: "Unique sessions in the scope" })
  sessions!: number;

  @ApiProperty({ description: `players < ${MINIMUM_SAMPLE}` })
  insufficient!: boolean;

  @ApiProperty({ example: MINIMUM_SAMPLE })
  minimum!: number;
}

export class DashboardSummaryDto {
  @ApiProperty()
  uniquePlayers!: number;

  @ApiProperty()
  sessions!: number;

  @ApiProperty({
    type: Number,
    nullable: true,
    description:
      "Players with 2+ attempts in some challenge. Null when the sample is insufficient",
  })
  playersWithRetry!: number | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: "playersWithRetry / players who started some challenge",
  })
  playersWithRetryRate!: number | null;
}

export class DashboardPhaseDto {
  @ApiProperty({ example: "level_01" })
  phase!: string;

  @ApiProperty()
  started!: number;

  @ApiProperty({
    description: `True below ${MINIMUM_SAMPLE} players who started. Then every number but started is null`,
  })
  insufficient!: boolean;

  @ApiProperty({ type: Number, nullable: true })
  completed!: number | null;

  @ApiProperty({ type: Number, nullable: true })
  completionRate!: number | null;

  @ApiProperty({ type: Number, nullable: true })
  medianDurationMs!: number | null;
}

export class DashboardChallengeDto {
  @ApiProperty({ enum: CHALLENGE_IDS })
  id!: ChallengeId;

  @ApiProperty({ enum: CHALLENGE_STEPS })
  step!: ChallengeStep;

  @ApiProperty({ example: "level_01" })
  phase!: string;

  @ApiProperty()
  started!: number;

  @ApiProperty({
    description: `True below ${MINIMUM_SAMPLE} players who started. Then every number but started is null`,
  })
  insufficient!: boolean;

  @ApiProperty({ type: Number, nullable: true })
  completed!: number | null;

  @ApiProperty({ type: Number, nullable: true })
  completionRate!: number | null;

  @ApiProperty({ type: Number, nullable: true })
  playersWithRetry!: number | null;

  @ApiProperty({ type: Number, nullable: true })
  retryRate!: number | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: "Sum of max(attempts - 1, 0) per player",
  })
  totalRetries!: number | null;

  @ApiProperty({ type: Number, nullable: true })
  avgAttempts!: number | null;

  @ApiProperty({ type: Number, nullable: true })
  medianAttempts!: number | null;

  @ApiProperty({ type: Number, nullable: true })
  firstTryRate!: number | null;

  @ApiProperty({ type: Number, nullable: true })
  medianDurationMs!: number | null;
}

export class DashboardFunnelStepDto {
  @ApiProperty({ example: "level_01:start" })
  id!: string;

  @ApiProperty({ example: "Início da Fase 1" })
  label!: string;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: `null on a challenge or phase completion below ${MINIMUM_SAMPLE} players who started it`,
  })
  players!: number | null;
}

export class DashboardFunnelDto {
  @ApiProperty({ example: "level_01" })
  phase!: string;

  @ApiProperty({ type: [DashboardFunnelStepDto] })
  steps!: DashboardFunnelStepDto[];
}

export class DashboardBossDto {
  @ApiProperty({ example: "level_02" })
  phase!: string;

  @ApiProperty({ description: "Players who faced the boss" })
  started!: number;

  @ApiProperty({
    description: `True below ${MINIMUM_SAMPLE} players who started. Then every number but started is null`,
  })
  insufficient!: boolean;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: "Players who beat the boss",
  })
  completed!: number | null;

  @ApiProperty({ type: Number, nullable: true })
  completionRate!: number | null;

  @ApiProperty({ type: Number, nullable: true })
  medianAttempts!: number | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: "Median time of the fight each player won first",
  })
  medianDurationMs!: number | null;
}

export class DashboardTokensDto {
  @ApiProperty({ example: "level_02" })
  phase!: string;

  @ApiProperty({ description: "Players who collected at least one token" })
  collectors!: number;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: `Different tokens per collector. Null below ${MINIMUM_SAMPLE} collectors`,
  })
  avgCollected!: number | null;

  @ApiProperty({
    description: "Players for whom Sof-IA turned the paid terminal on",
  })
  spenders!: number;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: `Tokens per spender. Null below ${MINIMUM_SAMPLE} spenders`,
  })
  avgSpent!: number | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: `Spenders with the whole cost. Null below ${MINIMUM_SAMPLE} spenders`,
  })
  fullCost!: number | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: "fullCost / spenders",
  })
  fullCostRate!: number | null;
}

export class DashboardGroupDto {
  @ApiProperty({ example: "equipe-1" })
  groupSlug!: string;

  @ApiProperty()
  players!: number;

  @ApiProperty()
  insufficient!: boolean;
}

export type RecommendationLevel =
  | "priority"
  | "reinforce"
  | "consolidated"
  | "monitor"
  | "insufficient";

export type RecommendationRuleId = "R0" | "R1" | "R2" | "R3" | "R4";

export class RecommendationIndicatorDto {
  @ApiProperty({ enum: ["completionRate", "firstTryRate", "retryRate"] })
  key!: "completionRate" | "firstTryRate" | "retryRate";

  @ApiProperty({ description: "The challenge's rate, from 0 to 1" })
  value!: number;

  @ApiProperty({ enum: ["lt", "gte"] })
  comparison!: "lt" | "gte";

  @ApiProperty({ description: "The rule's threshold, from 0 to 1" })
  threshold!: number;
}

export class DashboardRecommendationDto {
  @ApiProperty({ enum: CHALLENGE_IDS })
  challengeId!: ChallengeId;

  @ApiProperty({ enum: CHALLENGE_STEPS })
  step!: ChallengeStep;

  @ApiProperty({ example: "level_01" })
  phase!: string;

  @ApiProperty({
    enum: ["priority", "reinforce", "consolidated", "monitor", "insufficient"],
  })
  level!: RecommendationLevel;

  @ApiProperty({
    enum: ["R0", "R1", "R2", "R3", "R4"],
    description: "The rule that matched. See recomendacoes-de-capacitacao.md",
  })
  rule!: RecommendationRuleId;

  @ApiProperty({
    type: [RecommendationIndicatorDto],
    description: "The indicators that made the rule match. Empty on R0",
  })
  indicators!: RecommendationIndicatorDto[];

  @ApiProperty({ description: "Why, in Portuguese, from the indicators" })
  reason!: string;

  @ApiProperty({ description: "The T&D action, in Portuguese" })
  action!: string;
}

export class DashboardMetricsDto {
  @ApiProperty({ example: "empresa-exemplo" })
  institutionSlug!: string;

  @ApiProperty({ type: DashboardFiltersDto })
  filters!: DashboardFiltersDto;

  @ApiProperty({ example: "2026-11-18T12:00:00.000Z" })
  generatedAt!: string;

  @ApiProperty({ type: String, nullable: true })
  lastEventAt!: string | null;

  @ApiProperty({ type: DashboardSampleDto })
  sample!: DashboardSampleDto;

  @ApiProperty({ type: DashboardSummaryDto })
  summary!: DashboardSummaryDto;

  @ApiProperty({ type: [DashboardPhaseDto] })
  phases!: DashboardPhaseDto[];

  @ApiProperty({ type: [DashboardChallengeDto] })
  challenges!: DashboardChallengeDto[];

  @ApiProperty({
    type: [DashboardFunnelDto],
    description: "One per phase of `phases`, in the same order",
  })
  funnels!: DashboardFunnelDto[];

  @ApiProperty({
    type: [DashboardBossDto],
    description: "One per phase of `phases` that has a boss",
  })
  bosses!: DashboardBossDto[];

  @ApiProperty({
    type: [DashboardTokensDto],
    description: "AI tokens, one per phase of `phases`",
  })
  tokens!: DashboardTokensDto[];

  @ApiProperty({ type: [DashboardGroupDto] })
  groups!: DashboardGroupDto[];

  @ApiProperty({
    type: [DashboardRecommendationDto],
    description:
      "One per challenge, in funnel order. Empty when the sample is insufficient",
  })
  recommendations!: DashboardRecommendationDto[];
}
