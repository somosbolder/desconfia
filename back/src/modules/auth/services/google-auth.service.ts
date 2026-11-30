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
import {
  AccountApprovalService,
  accountPendingApproval,
} from "./account-approval.service";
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
 * Kept from the gameplate: one row per e-mail. A confirmed password account
 * with the same e-mail is the same account, and an e-mail that belongs to a
 * player is refused instead of being promoted to institution. Unlike the
 * gameplate, an unconfirmed account is never adopted: it is replaced.
 *
 * With REGISTRATION_REQUIRES_APPROVAL on, a new account is created pending,
 * the Bolder is told, and the login answers a 403 `account_pending_approval`
 * instead of a session (#382). So does every later login until the Bolder
 * releases the account.
 */
@Injectable()
export class GoogleAuthService {
  constructor(
    private readonly logger: PinoLogger,
    private readonly verifier: GoogleIdTokenVerifier,
    private readonly userService: UserService,
    private readonly passwordAuthService: PasswordAuthService,
    private readonly accountApprovalService: AccountApprovalService,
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
      if (existing.isEmailVerified) {
        if (!existing.isApproved) {
          this.logger.warn(
            { userId: existing.id },
            "Google login: account pending approval",
          );
          throw accountPendingApproval();
        }
        this.logger.info({ userId: existing.id }, "User logged in via Google");
        return this.passwordAuthService.sessionFor(existing);
      }
      // Google proves the e-mail belongs to this person, but not that the
      // password of an unconfirmed account does: anyone could have signed up
      // with this e-mail and be waiting for the owner to adopt the account.
      // So the unconfirmed account is deleted, its rows go with it through
      // the foreign keys, and a fresh one is created below.
      await this.userService.delete(existing.id);
      this.logger.info(
        { userId: existing.id },
        "Unconfirmed account replaced on Google login",
      );
    }

    // No name or slug yet: the institution gate in the front sends the
    // account to onboarding, which asks for the institution name and the terms.
    const user = await this.userService.create({
      email: identity.email,
      role: Role.Institution,
      institutionSlug: null,
      institutionName: null,
      passwordHash: null,
      isEmailVerified: true,
      isActive: true,
      isApproved: this.accountApprovalService.approvedOnCreation,
    });
    this.logger.info(
      { userId: user.id },
      "Institution account created via Google",
    );
    if (!user.isApproved) {
      this.accountApprovalService.notifyPending(user, "google");
      throw accountPendingApproval();
    }
    return this.passwordAuthService.sessionFor(user);
  }
}
