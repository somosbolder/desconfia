import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Post,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";
import { Role } from "../../users/enums/role.enum";
import type { User } from "../../users/user.entity";
import { CurrentUser } from "../decorators/current-user.decorator";
import { Roles } from "../decorators/roles.decorator";
import { InstitutionProfileDto } from "../dto/auth-session-response.dto";
import { DeleteAccountDto } from "../dto/delete-account.dto";
import { InstitutionConsentDto } from "../dto/institution-consent.dto";
import { InstitutionOnboardingDto } from "../dto/institution-onboarding.dto";
import { InstitutionOnboardingResponseDto } from "../dto/institution-onboarding-response.dto";
import { InstitutionAccountService } from "../services/institution-account.service";
import { PasswordAuthService } from "../services/password-auth.service";

/**
 * The logged-in institution's own account. Replaces the gameplate's
 * `/auth/oauth/onboarding` and `/auth/oauth/consent`, which trusted a shared
 * upsert token and a `userId` in the body. Every route here takes the
 * account from the Bearer access token (#271).
 */
@ApiTags("Institution account")
@ApiBearerAuth("access-token")
@ApiUnauthorizedResponse({ description: "Missing or invalid access token" })
@ApiForbiddenResponse({ description: "Not an institution account" })
@Roles(Role.Institution)
@Controller("auth/institution")
export class InstitutionAccountController {
  constructor(
    private readonly institutionAccountService: InstitutionAccountService,
    private readonly passwordAuthService: PasswordAuthService,
  ) {}

  @Get("me")
  @ApiOperation({ summary: "The logged-in institution's own profile" })
  @ApiOkResponse({ type: InstitutionProfileDto })
  async me(@CurrentUser() user: User): Promise<InstitutionProfileDto> {
    return this.passwordAuthService.profileOf(user);
  }

  @Post("onboarding")
  @HttpCode(200)
  @ApiOperation({ summary: "Set the institution name and slug once" })
  @ApiOkResponse({
    type: InstitutionOnboardingResponseDto,
    description: "Onboarded now, or already onboarded with the existing slug",
  })
  @ApiBadRequestResponse({ description: "Invalid input or outdated terms" })
  async onboarding(
    @CurrentUser() user: User,
    @Body() dto: InstitutionOnboardingDto,
  ): Promise<InstitutionOnboardingResponseDto> {
    return this.institutionAccountService.onboard(
      user,
      dto.institutionName,
      dto.termsVersion,
    );
  }

  @Post("terms")
  @HttpCode(200)
  @ApiOperation({ summary: "Record acceptance of the current Terms of Use" })
  @ApiOkResponse({ schema: { example: { termsAccepted: true } } })
  @ApiBadRequestResponse({ description: "Outdated terms version" })
  async terms(
    @CurrentUser() user: User,
    @Body() dto: InstitutionConsentDto,
  ): Promise<{ termsAccepted: true }> {
    await this.institutionAccountService.acceptTerms(user, dto.termsVersion);
    return { termsAccepted: true };
  }

  @Delete("me")
  @HttpCode(204)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 900000 } })
  @ApiOperation({
    summary: "Delete the account, its links and the events of its institution",
  })
  @ApiNoContentResponse({ description: "Account deleted" })
  @ApiBadRequestResponse({
    description: "Wrong password",
    schema: {
      example: {
        statusCode: 400,
        code: "invalid_password",
        message: "Invalid password",
      },
    },
  })
  @ApiTooManyRequestsResponse({ description: "Too many requests" })
  async deleteAccount(
    @CurrentUser() user: User,
    @Body() dto: DeleteAccountDto,
  ): Promise<void> {
    await this.institutionAccountService.deleteAccount(user, dto.password);
  }
}
