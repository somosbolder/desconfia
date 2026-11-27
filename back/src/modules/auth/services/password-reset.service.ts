import { Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import { PinoLogger } from "nestjs-pino";
import { ConfigService } from "../../../core/config/config.service";
import { EMAIL_SERVICE } from "../../../core/email/email.constants";
import type { IEmailService } from "../../../core/email/interfaces/email-service.interface";
import { Role } from "../../users/enums/role.enum";
import { UserService } from "../../users/user.service";
import { MagicLinkTokenType } from "../enums/magic-link-token-type.enum";
import { AccountApprovalService } from "./account-approval.service";
import { MagicLinkService } from "./magic-link.service";
import { PasswordService } from "./password.service";
import { TokenService } from "./token.service";

/** Same body whether or not the e-mail has an account. */
const REQUEST_RECEIVED = { message: "Password reset requested" };

/** Front page that reads the token and asks for the new password. */
export const RESET_PASSWORD_PATH = "/reset-password";

/**
 * Password reset for institution accounts, ported from the gameplate's
 * PasswordAuthService into its own service.
 *
 * What changed for DesconfIA (#271):
 * - The e-mail goes out without being awaited. Answer time and status then
 *   do not depend on whether the account exists or the SMTP server is slow
 *   or down, so the endpoint cannot be used to find out which addresses have
 *   an account.
 * - Confirming revokes every refresh token of the account. Access tokens
 *   already issued still run until they expire, since the back keeps no
 *   list of them per account and has no refresh route. A session opened
 *   with the old password lasts until then.
 * - Confirming also confirms the e-mail: whoever opened the link reads that
 *   inbox, which is what the confirmation link proves too. If the account
 *   waits for the Bolder's release, the Bolder is told then, as it would be
 *   by the confirmation link (#382).
 * - No PostHog events.
 */
@Injectable()
export class PasswordResetService {
  constructor(
    private readonly logger: PinoLogger,
    private readonly configService: ConfigService,
    private readonly userService: UserService,
    private readonly passwordService: PasswordService,
    private readonly tokenService: TokenService,
    private readonly magicLinkService: MagicLinkService,
    @Inject(EMAIL_SERVICE) private readonly emailService: IEmailService,
    private readonly accountApprovalService: AccountApprovalService,
  ) {}

  async request(email: string): Promise<{ message: string }> {
    const user = await this.userService.findByEmail(email);
    if (!user?.isActive || user.role !== Role.Institution) {
      this.logger.warn(
        { userId: user?.id },
        "Password reset requested for missing, inactive or non-institution account",
      );
      return REQUEST_RECEIVED;
    }

    const expiresInMinutes = this.configService.passwordResetExpirationMinutes;
    const { rawToken } = await this.magicLinkService.createMagicLink(
      user.id,
      MagicLinkTokenType.PasswordReset,
      expiresInMinutes,
    );

    const resetUrl = new URL(
      RESET_PASSWORD_PATH,
      this.configService.frontendUrl,
    );
    resetUrl.searchParams.set("token", rawToken);

    this.emailService
      .sendPasswordResetEmail(user.email, resetUrl.toString(), expiresInMinutes)
      .then(() =>
        this.logger.info({ userId: user.id }, "Password reset link sent"),
      )
      .catch((error: unknown) =>
        this.logger.error(
          { userId: user.id, err: error },
          "Password reset e-mail failed",
        ),
      );

    return REQUEST_RECEIVED;
  }

  async confirm(
    rawToken: string,
    newPassword: string,
  ): Promise<{ message: string }> {
    const token = await this.magicLinkService.consume(
      rawToken,
      MagicLinkTokenType.PasswordReset,
    );
    if (!token?.user.isActive || token.user.role !== Role.Institution) {
      throw new UnauthorizedException("Invalid or expired reset link");
    }

    const passwordHash = await this.passwordService.hash(newPassword);
    await this.userService.setPasswordHash(token.user.id, passwordHash);
    if (!token.user.isEmailVerified) {
      await this.userService.markEmailVerified(token.user.id);
      if (!token.user.isApproved) {
        this.accountApprovalService.notifyPending(token.user, "password");
      }
    }
    await this.tokenService.revokeAllUserTokens(token.user.id);

    this.logger.info({ userId: token.user.id }, "Password reset completed");
    return { message: "Password updated" };
  }
}
