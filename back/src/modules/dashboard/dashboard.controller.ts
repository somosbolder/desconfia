import { Controller, Get, Query } from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { CurrentInstitutionSlug } from "../auth/decorators/current-institution-slug.decorator";
import { Roles } from "../auth/decorators/roles.decorator";
import { Role } from "../users/enums/role.enum";
import { DashboardMetricsService } from "./dashboard-metrics.service";
import { DashboardMetricsDto } from "./dto/dashboard-metrics.dto";
import { DashboardMetricsQueryDto } from "./dto/dashboard-metrics-query.dto";

/**
 * Indicators of the institutional dashboard (#274). Reuses the module and
 * the `/metrics` route of the gameplate, with new queries scoped to the
 * institution in the access token.
 */
@ApiTags("Dashboard")
@ApiBearerAuth("access-token")
@ApiUnauthorizedResponse({ description: "Missing or invalid access token" })
@ApiForbiddenResponse({
  description: "Not an institution account, or onboarding not finished",
})
@Roles(Role.Institution)
@Controller("dashboard")
export class DashboardController {
  constructor(private readonly metricsService: DashboardMetricsService) {}

  @Get("metrics")
  @ApiOperation({ summary: "The institution's dashboard indicators" })
  @ApiOkResponse({ type: DashboardMetricsDto })
  @ApiBadRequestResponse({ description: "Invalid filter" })
  async metrics(
    @CurrentInstitutionSlug() institutionSlug: string,
    @Query() query: DashboardMetricsQueryDto,
  ): Promise<DashboardMetricsDto> {
    return this.metricsService.metrics(institutionSlug, query);
  }
}
