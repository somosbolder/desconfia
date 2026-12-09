import { ApiProperty } from "@nestjs/swagger";
import {
  CHALLENGES,
  type ChallengeId,
  type ChallengeStep,
  MINIMUM_SAMPLE,
} from "../dashboard.constants";
import { DashboardFiltersDto } from "./dashboard-metrics.dto";

// Response of GET /dashboard/benchmark, from #388: the attempts of the
// institution next to those of every player of the DesconfIA. Rates are
// fractions from 0 to 1, or null when the denominator is 0. The overall
// side carries only counts, never an institution or a group.

export const ATTEMPT_BUCKETS = ["1", "2", "3", "4+"] as const;
export type AttemptBucket = (typeof ATTEMPT_BUCKETS)[number];

export class DashboardAttemptBucketDto {
  @ApiProperty({ enum: ATTEMPT_BUCKETS, example: "2" })
  attempts!: AttemptBucket;

  @ApiProperty({ description: "Players with that many attempts" })
  players!: number;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: "players / attempted",
  })
  rate!: number | null;
}

export class DashboardBenchmarkSideDto {
  @ApiProperty({
    type: Number,
    nullable: true,
    description:
      "Players who started the challenge. Null when the whole side is hidden",
  })
  started!: number | null;

  @ApiProperty({
    description: `True below ${MINIMUM_SAMPLE} players. Then every number but started is null, and the distribution is empty`,
  })
  insufficient!: boolean;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: "Players of the cohort with at least one attempt",
  })
  attempted!: number | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: "Players whose earliest attempt numbered 1 was correct",
  })
  firstTryCorrect!: number | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: "firstTryCorrect / attempted",
  })
  firstTryRate!: number | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: "Players with 2 or more attempts",
  })
  playersWithRetry!: number | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: "playersWithRetry / started",
  })
  retryRate!: number | null;

  @ApiProperty({ type: [DashboardAttemptBucketDto] })
  distribution!: DashboardAttemptBucketDto[];
}

export class DashboardBenchmarkChallengeDto {
  @ApiProperty({ enum: CHALLENGES.map((c) => c.id) })
  id!: ChallengeId;

  @ApiProperty({ enum: CHALLENGES.map((c) => c.step) })
  step!: ChallengeStep;

  @ApiProperty({ example: "level_01" })
  phase!: string;

  @ApiProperty({ type: DashboardBenchmarkSideDto })
  institution!: DashboardBenchmarkSideDto;

  @ApiProperty({ type: DashboardBenchmarkSideDto })
  overall!: DashboardBenchmarkSideDto;
}

export class DashboardBenchmarkSampleDto {
  @ApiProperty({
    type: Number,
    nullable: true,
    description: "Unique players. Null on an insufficient overall side",
  })
  players!: number | null;

  @ApiProperty()
  insufficient!: boolean;
}

export class DashboardBenchmarkDto {
  @ApiProperty({
    type: DashboardFiltersDto,
    description: "The group filters only the institution side",
  })
  filters!: DashboardFiltersDto;

  @ApiProperty({ example: "2026-11-18T12:00:00.000Z" })
  generatedAt!: string;

  @ApiProperty({ example: MINIMUM_SAMPLE })
  minimum!: number;

  @ApiProperty({ type: DashboardBenchmarkSampleDto })
  institution!: DashboardBenchmarkSampleDto;

  @ApiProperty({ type: DashboardBenchmarkSampleDto })
  overall!: DashboardBenchmarkSampleDto;

  @ApiProperty({ type: [DashboardBenchmarkChallengeDto] })
  challenges!: DashboardBenchmarkChallengeDto[];
}
