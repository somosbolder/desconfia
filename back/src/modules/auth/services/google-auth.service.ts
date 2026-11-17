import {
  ConflictException,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import { PinoLogger } from "nestjs-pino";
import { Role } from "../../users/enums/role.enum";
import { UserService } from "../../users/user.service";
import type { AuthSessionResponseDto } from "../dto/auth-session-response.dto";
import { GoogleIdTokenVerifier } from "./google-id-token.verifier";
import { PasswordAuthService } from "./password-auth.service";

/**
 * Institution login with a Google account (#341). The front's NextAuth does
 * the Google sign-in and forwards the ID token. The back checks the token
 * itself, so it never trusts an e-mail the front claims, and no shared
 * secret is needed between the two.
 *
 * Differences from the gameplate's OAuth upsert:
 * - The back verifies the Google ID token instead of trusting a shared
 *   upsert token and an e-mail in the body.
 * - The answer is the same session as the password login, with the back's
 *   own access and refresh tokens.
 *
 * Kept from the gameplate: one row per e-mail. A password account with the
 * same e-mail is the same account, and an e-mail that belongs to a player is
 * refused instead of being promoted to institution.
 */
@Injectable()
export class GoogleAuthService {
  constructor(
    private readonly logger: PinoLogger,
    private readonly verifier: GoogleIdTokenVerifier,
    private readonly userService: UserService,
    private readonly passwordAuthService: PasswordAuthService,
  ) {}

  async login(idToken: string): Promise<AuthSessionResponseDto> {
    if (!this.verifier.isConfigured) {
      throw new ServiceUnavailableException("Google login is not configured");
    }

    const identity = await this.verifier.verify(idToken);
    if (!identity?.emailVerified) {
      this.logger.warn("Google login with an invalid or unverified token");
      throw new UnauthorizedException("Invalid Google token");
    }

    const existing = await this.userService.findByEmail(identity.email);
    if (existing) {
      if (existing.role !== Role.Institution) {
        this.logger.warn(
          { userId: existing.id },
          "Google login for an e-mail that belongs to a non-institution account",
        );
        throw new ConflictException({
          statusCode: 409,
          code: "email_in_use",
          message: "E-mail belongs to another kind of account",
        });
      }
      if (!existing.isActive) {
        this.logger.warn({ userId: existing.id }, "Google login: inactive");
        throw new UnauthorizedException("Invalid Google token");
      }
      // Google checked the inbox, which is what our confirmation link does.
      if (!existing.isEmailVerified) {
        await this.userService.markEmailVerified(existing.id);
        existing.isEmailVerified = true;
      }
      this.logger.info({ userId: existing.id }, "User logged in via Google");
      return this.passwordAuthService.sessionFor(existing);
    }

    // No name or slug yet: the middleware sends the account to onboarding,
    // which asks for the institution name and the terms.
    const user = await this.userService.create({
      email: identity.email,
      role: Role.Institution,
      institutionSlug: null,
      institutionName: null,
      passwordHash: null,
      isEmailVerified: true,
      isActive: true,
    });
    this.logger.info(
      { userId: user.id },
      "Institution account created via Google",
    );
    return this.passwordAuthService.sessionFor(user);
  }
}
