import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { PinoLogger } from "nestjs-pino";
import { isCurrentTermsVersion } from "../../../shared/consent/institution-terms";
import { ConsentService } from "../../consent/consent.service";
import { ConsentType } from "../../consent/enums/consent-type.enum";
import { Role } from "../../users/enums/role.enum";
import type { User } from "../../users/user.entity";
import { UserService } from "../../users/user.service";
import type {
  AuthSessionResponseDto,
  AuthTokensDto,
  InstitutionProfileDto,
} from "../dto/auth-session-response.dto";
import type { PasswordLoginDto } from "../dto/password-login.dto";
import type { PasswordRegisterDto } from "../dto/password-register.dto";
import {
  AccountApprovalService,
  accountPendingApproval,
} from "./account-approval.service";
import { EmailVerificationService } from "./email-verification.service";
import { InstitutionSlugService } from "./institution-slug.service";
import { PasswordService } from "./password.service";
import { TokenService } from "./token.service";

/**
 * Password credential surface for institution accounts, ported from the
 * gameplate's PasswordAuthService.
 *
 * What changed for DesconfIA (#271):
 * - Registration mails a confirmation link, and login refuses the account
 *   with a 403 `email_not_verified` until the link is opened. The 403 only
 *   comes after the right password, so it reveals nothing to a stranger.
 *   No welcome mail.
 * - The slug is derived from the institution name on the server. The client
 *   never sends it.
 * - Login returns the back's own access and refresh tokens in the body. The
 *   caller is the front's NextAuth server code, which keeps them in its
 *   encrypted session cookie and sends the access token as a Bearer header.
 *   There is no refresh route: the session ends when the access token
 *   expires, and the refresh token only serves logout, which revokes it.
 * - No PostHog events.
 *
 * One row per email. Registration for an email that already has an account
 * is refused with a 409 `email_unavailable`, and nothing is written or
 * mailed. The one exception is an account that was never confirmed and is
 * older than `STALE_UNVERIFIED_ACCOUNT_MS`: it is deleted and the
 * registration goes on, so an address typed by mistake does not stay
 * locked. `UnverifiedAccountPurgeService` deletes the rest every hour.
 *
 * With REGISTRATION_REQUIRES_APPROVAL on, the account is created pending
 * (#382). Login with the right password and a confirmed e-mail then answers
 * a 403 `account_pending_approval` until the Bolder releases it.
 */
/** Age after which an account that was never confirmed can be replaced. */
export const STALE_UNVERIFIED_ACCOUNT_MS = 24 * 60 * 60 * 1000;

function isStaleUnverified(user: User, now: Date): boolean {
  return (
    !user.isEmailVerified &&
    now.getTime() - user.createdAt.getTime() > STALE_UNVERIFIED_ACCOUNT_MS
  );
}

@Injectable()
export class PasswordAuthService {
  constructor(
    private readonly logger: PinoLogger,
    private readonly userService: UserService,
    private readonly passwordService: PasswordService,
    private readonly tokenService: TokenService,
    private readonly consentService: ConsentService,
    private readonly institutionSlugService: InstitutionSlugService,
    private readonly emailVerificationService: EmailVerificationService,
    private readonly accountApprovalService: AccountApprovalService,
  ) {}

  async register(
    dto: PasswordRegisterDto,
  ): Promise<{ message: string; approvalRequired: boolean }> {
    // Checked before the duplicate-email check below: a stale form has to
    // reload to get the current text, whatever happens to the e-mail.
    if (!isCurrentTermsVersion(dto.termsVersion)) {
      throw new BadRequestException("Outdated terms version");
    }

    const existing = await this.userService.findByEmail(dto.email);
    if (existing) {
      if (!isStaleUnverified(existing, new Date())) {
        this.logger.warn(
          { userId: existing.id },
          "Password registration refused: e-mail already has an account",
        );
        throw new ConflictException({
          statusCode: 409,
          code: "email_unavailable",
          message: "E-mail unavailable",
        });
      }
      // Deleted before the new account is created, so its slug is free again.
      // If the creation below fails, the old account stays gone: it was
      // eligible for the purge anyway.
      await this.userService.delete(existing.id);
      this.logger.info(
        { userId: existing.id },
        "Stale unverified account purged on new registration",
      );
    }

    const passwordHash = await this.passwordService.hash(dto.password);
    const institutionName = dto.institutionName.trim();
    const institutionSlug =
      await this.institutionSlugService.uniqueSlugFor(institutionName);

    const user = await this.userService.create({
      email: dto.email,
      role: Role.Institution,
      institutionSlug,
      institutionName,
      passwordHash,
      isEmailVerified: false,
      isActive: true,
      isApproved: this.accountApprovalService.approvedOnCreation,
    });

    // Awaited right after the account exists: the account must never be
    // reachable without the record that let it be created.
    await this.consentService.record(
      user.id,
      ConsentType.InstitutionTerms,
      dto.termsVersion,
    );

    this.logger.info(
      { userId: user.id },
      "Institution password account created",
    );
    await this.emailVerificationService.sendTo(user);
    return {
      message: "Registration received",
      approvalRequired: !user.isApproved,
    };
  }

  async login(dto: PasswordLoginDto): Promise<AuthSessionResponseDto> {
    const genericError = () =>
      new UnauthorizedException("Invalid email or password");

    const user = await this.userService.findByEmailWithPasswordHash(dto.email);

    if (
      !user?.isActive ||
      user.role !== Role.Institution ||
      !user.passwordHash
    ) {
      this.logger.warn(
        { userId: user?.id },
        "Password login attempted for missing, inactive, non-institution or passwordless account",
      );
      throw genericError();
    }

    const valid = await this.passwordService.verify(
      user.passwordHash,
      dto.password,
    );
    if (!valid) {
      this.logger.warn({ userId: user.id }, "Password login: wrong password");
      throw genericError();
    }

    if (!user.isEmailVerified) {
      this.logger.warn(
        { userId: user.id },
        "Password login: e-mail not verified",
      );
      throw new ForbiddenException({
        statusCode: 403,
        code: "email_not_verified",
        message: "E-mail not verified",
      });
    }

    if (!user.isApproved) {
      this.logger.warn(
        { userId: user.id },
        "Password login: account pending approval",
      );
      throw accountPendingApproval();
    }

    const session = await this.sessionFor(user);
    this.logger.info({ userId: user.id }, "User logged in via password");
    return session;
  }

  /**
   * Tokens and profile for an account that already proved who it is, by
   * password here or by Google in GoogleAuthService.
   */
  async sessionFor(user: User): Promise<AuthSessionResponseDto> {
    const tokens = await this.issueTokens(user);
    await this.userService.updateLastLoginAt(user.id);
    return {
      redirectTo: "/institution",
      ...tokens,
      user: await this.profileOf(user),
    };
  }

  async logout(rawRefreshToken: string): Promise<{ success: true }> {
    await this.tokenService.revokeRefreshToken(rawRefreshToken);
    return { success: true };
  }

  /**
   * What the front keeps in its session. `termsAccepted` travels with it so
   * the middleware can gate the dashboard without a back-end call per request.
   */
  async profileOf(user: User): Promise<InstitutionProfileDto> {
    return {
      id: user.id,
      email: user.email,
      role: user.role,
      institutionSlug: user.institutionSlug,
      institutionName: user.institutionName,
      termsAccepted: await this.consentService.hasCurrentConsent(
        user.id,
        ConsentType.InstitutionTerms,
      ),
    };
  }

  private async issueTokens(user: User): Promise<AuthTokensDto> {
    const { token: accessToken } = this.tokenService.generateAccessToken(user);
    const refreshToken = await this.tokenService.generateRefreshToken(user.id);
    return {
      accessToken,
      accessTokenExpiresAt: this.tokenService.accessTokenExpiresAt(accessToken),
      refreshToken,
    };
  }
}
