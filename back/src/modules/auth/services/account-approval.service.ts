import { ForbiddenException, Inject, Injectable } from "@nestjs/common";
import { PinoLogger } from "nestjs-pino";
import { ConfigService } from "../../../core/config/config.service";
import { EMAIL_SERVICE } from "../../../core/email/email.constants";
import type { IEmailService } from "../../../core/email/interfaces/email-service.interface";
import { Role } from "../../users/enums/role.enum";
import type { User } from "../../users/user.entity";
import { UserService } from "../../users/user.service";

/**
 * Command that releases an account, run in the back container in staging or
 * production. `npm run institution:approve -- <e-mail>` does the same from
 * the source in development.
 */
export const APPROVE_COMMAND = "npm run institution:approve:prod --";

/** Front page the "account released" e-mail links to. */
export const LOGIN_PATH = "/login";

/** Login answer for an account the Bolder has not released yet. */
export function accountPendingApproval(): ForbiddenException {
  return new ForbiddenException({
    statusCode: 403,
    code: "account_pending_approval",
    message: "Account pending approval",
  });
}

export type ApproveResult = "approved" | "already_approved" | "not_found";

/**
 * Release of new institution accounts by the Bolder (#382). With
 * REGISTRATION_REQUIRES_APPROVAL on, a new account starts with
 * `isApproved = false` and login refuses it. The Bolder hears about it by
 * e-mail once the account proves its address, by the confirmation link or
 * by Google, and releases it with the command in `scripts/`.
 *
 * Accounts created before the mode was turned on stay released, and an
 * account that is still pending stays pending if the mode is turned off.
 */
@Injectable()
export class AccountApprovalService {
  constructor(
    private readonly logger: PinoLogger,
    private readonly configService: ConfigService,
    private readonly userService: UserService,
    @Inject(EMAIL_SERVICE) private readonly emailService: IEmailService,
  ) {}

  /** `isApproved` for an account created now. */
  get approvedOnCreation(): boolean {
    return !this.configService.registrationRequiresApproval;
  }

  /**
   * Tells the Bolder that `user` waits for release. Not awaited, like the
   * other e-mails, so a slow SMTP server does not hold the login answer.
   */
  notifyPending(user: User, via: "password" | "google"): void {
    const to = this.configService.registrationApprovalEmail;
    if (!to) {
      this.logger.warn(
        { userId: user.id },
        "Account pending approval, and REGISTRATION_APPROVAL_EMAIL is not set",
      );
      return;
    }
    this.emailService
      .sendApprovalRequestEmail(to, {
        email: user.email,
        institutionName: user.institutionName,
        via,
        approveCommand: `${APPROVE_COMMAND} ${user.email}`,
      })
      .then(() =>
        this.logger.info({ userId: user.id }, "Approval request e-mail sent"),
      )
      .catch((error: unknown) =>
        this.logger.error(
          { userId: user.id, err: error },
          "Approval request e-mail failed",
        ),
      );
  }

  /** Institution accounts waiting for release, oldest first. */
  async listPending(): Promise<User[]> {
    return this.userService.findPendingApproval();
  }

  /**
   * Releases the institution account with this e-mail and tells it so. The
   * e-mail is awaited: the command exits right after, and a failure only
   * logs, because the account is released either way.
   */
  async approve(rawEmail: string): Promise<ApproveResult> {
    const email = rawEmail.trim().toLowerCase();
    const user = await this.userService.findByEmail(email);
    if (!user || user.role !== Role.Institution) return "not_found";
    if (user.isApproved) return "already_approved";

    await this.userService.markApproved(user.id);
    this.logger.info({ userId: user.id }, "Institution account approved");

    const loginUrl = new URL(
      LOGIN_PATH,
      this.configService.frontendUrl,
    ).toString();
    try {
      await this.emailService.sendAccountApprovedEmail(user.email, loginUrl);
    } catch (error) {
      this.logger.error(
        { userId: user.id, err: error },
        "Account approved e-mail failed",
      );
    }
    return "approved";
  }
}
