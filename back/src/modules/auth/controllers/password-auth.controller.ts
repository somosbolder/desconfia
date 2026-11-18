import { Body, Controller, HttpCode, Post } from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { Public } from "../decorators/public.decorator";
import { ThrottleByEmail } from "../decorators/throttle-by-email.decorator";
import {
  AuthSessionResponseDto,
  AuthTokensDto,
} from "../dto/auth-session-response.dto";
import { EmailVerificationConfirmDto } from "../dto/email-verification-confirm.dto";
import { EmailVerificationRequestDto } from "../dto/email-verification-request.dto";
import { PasswordLoginDto } from "../dto/password-login.dto";
import { PasswordRegisterDto } from "../dto/password-register.dto";
import { PasswordResetConfirmDto } from "../dto/password-reset-confirm.dto";
import { PasswordResetRequestDto } from "../dto/password-reset-request.dto";
import { RefreshTokenDto } from "../dto/refresh-token.dto";
import { EmailVerificationService } from "../services/email-verification.service";
import { PasswordAuthService } from "../services/password-auth.service";
import { PasswordResetService } from "../services/password-reset.service";

/**
 * Password credential surface for institution accounts, ported from the
 * gameplate, with the e-mail confirmation and the password reset. Refresh
 * and logout take
 * the refresh token in the body, because the caller is the front's server
 * code and not a browser holding a cookie.
 */
@ApiTags("Authentication")
@Controller("auth/password")
export class PasswordAuthController {
  constructor(
    private readonly passwordAuthService: PasswordAuthService,
    private readonly passwordResetService: PasswordResetService,
    private readonly emailVerificationService: EmailVerificationService,
  ) {}

  @Public()
  @ThrottleByEmail(3, 3600000)
  @Post("register")
  @HttpCode(200)
  @ApiOperation({
    summary: "Register a new institution account with a password",
  })
  @ApiBody({ type: PasswordRegisterDto })
  @ApiOkResponse({
    description:
      "Account created, or a stale unconfirmed account with this e-mail replaced",
    schema: { example: { message: "Registration received" } },
  })
  @ApiBadRequestResponse({ description: "Invalid input or outdated terms" })
  @ApiConflictResponse({
    description:
      "The e-mail already has a confirmed account, or one created less than 24 hours ago",
    schema: {
      example: {
        statusCode: 409,
        code: "email_unavailable",
        message: "E-mail unavailable",
      },
    },
  })
  @ApiTooManyRequestsResponse({ description: "Too many requests" })
  async register(
    @Body() dto: PasswordRegisterDto,
  ): Promise<{ message: string }> {
    return this.passwordAuthService.register(dto);
  }

  @Public()
  @ThrottleByEmail(5, 900000)
  @Post("login")
  @HttpCode(200)
  @ApiOperation({
    summary: "Login with email + password (institution accounts only)",
  })
  @ApiBody({ type: PasswordLoginDto })
  @ApiOkResponse({ type: AuthSessionResponseDto })
  @ApiUnauthorizedResponse({ description: "Invalid email or password" })
  @ApiForbiddenResponse({
    description: "Right password, but the e-mail is not confirmed yet",
    schema: {
      example: {
        statusCode: 403,
        code: "email_not_verified",
        message: "E-mail not verified",
      },
    },
  })
  @ApiTooManyRequestsResponse({ description: "Too many requests" })
  async login(@Body() dto: PasswordLoginDto): Promise<AuthSessionResponseDto> {
    return this.passwordAuthService.login(dto);
  }

  @Public()
  @Post("refresh")
  @HttpCode(200)
  @ApiOperation({ summary: "Trade a refresh token for a new token pair" })
  @ApiBody({ type: RefreshTokenDto })
  @ApiOkResponse({ type: AuthTokensDto })
  @ApiUnauthorizedResponse({
    description: "Unknown, expired or already used refresh token",
  })
  async refresh(@Body() dto: RefreshTokenDto): Promise<AuthTokensDto> {
    return this.passwordAuthService.refresh(dto.refreshToken);
  }

  @Public()
  @Post("logout")
  @HttpCode(200)
  @ApiOperation({ summary: "Revoke a refresh token" })
  @ApiBody({ type: RefreshTokenDto })
  @ApiOkResponse({ schema: { example: { success: true } } })
  async logout(@Body() dto: RefreshTokenDto): Promise<{ success: true }> {
    return this.passwordAuthService.logout(dto.refreshToken);
  }

  @Public()
  @ThrottleByEmail(3, 3600000)
  @Post("reset/request")
  @HttpCode(200)
  @ApiOperation({ summary: "Request a password reset link by e-mail" })
  @ApiBody({ type: PasswordResetRequestDto })
  @ApiOkResponse({
    description: "Same body whether or not the e-mail has an account",
    schema: { example: { message: "Password reset requested" } },
  })
  @ApiBadRequestResponse({ description: "Invalid e-mail" })
  @ApiTooManyRequestsResponse({ description: "Too many requests" })
  async requestReset(
    @Body() dto: PasswordResetRequestDto,
  ): Promise<{ message: string }> {
    return this.passwordResetService.request(dto.email);
  }

  @Public()
  @Post("reset/confirm")
  @HttpCode(200)
  @ApiOperation({ summary: "Set a new password with a reset link token" })
  @ApiBody({ type: PasswordResetConfirmDto })
  @ApiOkResponse({ schema: { example: { message: "Password updated" } } })
  @ApiBadRequestResponse({ description: "Invalid input" })
  @ApiUnauthorizedResponse({ description: "Invalid or expired reset link" })
  async confirmReset(
    @Body() dto: PasswordResetConfirmDto,
  ): Promise<{ message: string }> {
    return this.passwordResetService.confirm(dto.token, dto.newPassword);
  }

  @Public()
  @ThrottleByEmail(3, 3600000)
  @Post("verify-email/request")
  @HttpCode(200)
  @ApiOperation({ summary: "Send a new e-mail confirmation link" })
  @ApiBody({ type: EmailVerificationRequestDto })
  @ApiOkResponse({
    description:
      "Same body whether or not the e-mail has an account waiting confirmation",
    schema: { example: { message: "Verification e-mail requested" } },
  })
  @ApiBadRequestResponse({ description: "Invalid e-mail" })
  @ApiTooManyRequestsResponse({ description: "Too many requests" })
  async requestEmailVerification(
    @Body() dto: EmailVerificationRequestDto,
  ): Promise<{ message: string }> {
    return this.emailVerificationService.request(dto.email);
  }

  @Public()
  @Post("verify-email/confirm")
  @HttpCode(200)
  @ApiOperation({ summary: "Confirm the e-mail with the link token" })
  @ApiBody({ type: EmailVerificationConfirmDto })
  @ApiOkResponse({ schema: { example: { message: "E-mail verified" } } })
  @ApiBadRequestResponse({ description: "Invalid input" })
  @ApiUnauthorizedResponse({
    description: "Invalid or expired verification link",
  })
  async confirmEmailVerification(
    @Body() dto: EmailVerificationConfirmDto,
  ): Promise<{ message: string }> {
    return this.emailVerificationService.confirm(dto.token);
  }
}
