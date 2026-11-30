import { Body, Controller, HttpCode, Post } from "@nestjs/common";
import {
  ApiBody,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { Public } from "../decorators/public.decorator";
import { AuthSessionResponseDto } from "../dto/auth-session-response.dto";
import { GoogleLoginDto } from "../dto/google-login.dto";
import { GoogleAuthService } from "../services/google-auth.service";

/**
 * Google login for institution accounts (#341). The caller is the front's
 * NextAuth server code, right after Google signed the user in.
 */
@ApiTags("Authentication")
@Controller("auth/google")
export class GoogleAuthController {
  constructor(private readonly googleAuthService: GoogleAuthService) {}

  @Public()
  @Post("login")
  @HttpCode(200)
  @ApiOperation({
    summary: "Log in or create an institution account with a Google ID token",
  })
  @ApiBody({ type: GoogleLoginDto })
  @ApiOkResponse({ type: AuthSessionResponseDto })
  @ApiUnauthorizedResponse({
    description: "Invalid token, unverified Google e-mail or inactive account",
  })
  @ApiConflictResponse({
    description: "The e-mail belongs to a non-institution account",
    schema: {
      example: {
        statusCode: 409,
        code: "email_in_use",
        message: "E-mail belongs to another kind of account",
      },
    },
  })
  @ApiForbiddenResponse({
    description:
      "The account waits for the Bolder's release. Only with REGISTRATION_REQUIRES_APPROVAL on",
    schema: {
      example: {
        statusCode: 403,
        code: "account_pending_approval",
        message: "Account pending approval",
      },
    },
  })
  @ApiServiceUnavailableResponse({
    description: "GOOGLE_CLIENT_ID is not set",
  })
  async login(@Body() dto: GoogleLoginDto): Promise<AuthSessionResponseDto> {
    return this.googleAuthService.login(dto.idToken);
  }
}
