import { Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import { PinoLogger } from "nestjs-pino";
import { ConfigService } from "../../../core/config/config.service";
import { EMAIL_SERVICE } from "../../../core/email/email.constants";
import type { IEmailService } from "../../../core/email/interfaces/email-service.interface";
import { Role } from "../../users/enums/role.enum";
import type { User } from "../../users/user.entity";
import { UserService } from "../../users/user.service";
import { MagicLinkTokenType } from "../enums/magic-link-token-type.enum";
import { AccountApprovalService } from "./account-approval.service";
import { MagicLinkService } from "./magic-link.service";

/** Same body whether or not the e-mail has an account waiting confirmation. */
const REQUEST_RECEIVED = { message: "Verification e-mail requested" };

/** Front page that reads the token and confirms the e-mail. */
export const VERIFY_EMAIL_PATH = "/verify-email";

/**
 * E-mail confirmation for institution accounts (#271). Registration sends a
 * link, and login refuses the account until the link is opened. The link
 * reuses the magic-link tokens with the `verification` type, so only its
 * SHA-256 is stored and a new link retires the older ones.
 *
 * Like the password reset, the e-mail goes out without being awaited, so
 * answer time does not tell whether the address has an account.
 *
 * Confirming the e-mail of an account that waits for the Bolder's release
 * tells the Bolder (#382). The answer says so, for the page to explain why
 * login does not work yet.
 */
@Injectable()
export class EmailVerificationService {
  constructor(
    private readonly logger: PinoLogger,
    private readonly configService: ConfigService,
    private readonly userService: UserService,
    private readonly magicLinkService: MagicLinkService,
    @Inject(EMAIL_SERVICE) private readonly emailService: IEmailService,
    private readonly accountApprovalService: AccountApprovalService,
  ) {}

  /** Mails a new link to an account that still needs one. */
  async sendTo(user: User): Promise<void> {
    if (!user.isActive || user.role !== Role.Institution) return;
    if (user.isEmailVerified) return;

    const expiresInMinutes =
      this.configService.emailVerificationExpirationMinutes;
    const { rawToken } = await this.magicLinkService.createMagicLink(
      user.id,
      MagicLinkTokenType.Verification,
      expiresInMinutes,
    );

    const verifyUrl = new URL(
      VERIFY_EMAIL_PATH,
      this.configService.frontendUrl,
    );
    verifyUrl.searchParams.set("token", rawToken);

    this.emailService
      .sendEmailVerificationEmail(
        user.email,
        verifyUrl.toString(),
        expiresInMinutes,
      )
      .then(() =>
        this.logger.info({ userId: user.id }, "E-mail confirmation link sent"),
      )
      .catch((error: unknown) =>
        this.logger.error(
          { userId: user.id, err: error },
          "E-mail confirmation e-mail failed",
        ),
      );
  }

  /** "Resend the confirmation", from the login page. */
  async request(email: string): Promise<{ message: string }> {
    const user = await this.userService.findByEmail(email);
    if (user) {
      await this.sendTo(user);
    } else {
      this.logger.warn("E-mail confirmation requested for unknown e-mail");
    }
    return REQUEST_RECEIVED;
  }

  async confirm(
    rawToken: string,
  ): Promise<{ message: string; approvalRequired: boolean }> {
    const token = await this.magicLinkService.consume(
      rawToken,
      MagicLinkTokenType.Verification,
    );
    if (!token?.user.isActive || token.user.role !== Role.Institution) {
      throw new UnauthorizedException("Invalid or expired verification link");
    }

    await this.userService.markEmailVerified(token.user.id);
    this.logger.info({ userId: token.user.id }, "E-mail confirmed");
    if (!token.user.isApproved) {
      this.accountApprovalService.notifyPending(token.user, "password");
    }
    return {
      message: "E-mail verified",
      approvalRequired: !token.user.isApproved,
    };
  }
}
