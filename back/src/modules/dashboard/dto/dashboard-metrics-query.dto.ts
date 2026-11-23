import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsOptional, Matches } from "class-validator";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Filters of `GET /dashboard/metrics`. The institution never comes from the
 * query: it is the one in the access token.
 */
export class DashboardMetricsQueryDto {
  @ApiPropertyOptional({
    example: "2026-11-01",
    description: "First day, inclusive. Default: 29 days before `to`",
  })
  @IsOptional()
  @Matches(DATE, { message: "from must be a YYYY-MM-DD date" })
  from?: string;

  @ApiPropertyOptional({
    example: "2026-11-30",
    description: "Last day, inclusive. Default: today, in Brasília time",
  })
  @IsOptional()
  @Matches(DATE, { message: "to must be a YYYY-MM-DD date" })
  to?: string;

  @ApiPropertyOptional({ example: "equipe-1", description: "groupSlug" })
  @IsOptional()
  @Matches(/^[a-z0-9_-]{1,64}$/, { message: "group must be a group slug" })
  group?: string;

  @ApiPropertyOptional({ example: "level_01", description: "level_id" })
  @IsOptional()
  @Matches(/^level_\d{2}$/, { message: "phase must be a level_id" })
  phase?: string;
}
