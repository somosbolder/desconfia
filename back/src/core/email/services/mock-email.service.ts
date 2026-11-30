import { Injectable, Logger } from "@nestjs/common";
import type { ConfigService } from "../../config/config.service";
import type {
  IEmailService,
  PendingAccountSummary,
} from "../interfaces/email-service.interface";

/**
 * Stands in for SMTP when SMTP_HOST is empty. In development it logs the
 * link, so the confirmation and reset flows can be tested without a mail
 * server. Anywhere else it logs only that nothing was sent: a link in the
 * logs would let anyone who reads them confirm or take over the account.
 */
@Injectable()
export class MockEmailService implements IEmailService {
  private readonly logger = new Logger(MockEmailService.name);

  constructor(private readonly config: ConfigService) {}

  async sendEmailVerificationEmail(
    email: string,
    verifyUrl: string,
  ): Promise<void> {
    if (this.config.appEnv === "development") {
      this.logger.log(
        `[MockEmail] E-mail confirmation to ${email}: ${verifyUrl}`,
      );
      return;
    }
    this.logger.warn(
      "[MockEmail] SMTP_HOST is not set, e-mail confirmation not sent",
    );
  }

  async sendPasswordResetEmail(email: string, resetUrl: string): Promise<void> {
    if (this.config.appEnv === "development") {
      this.logger.log(`[MockEmail] Password reset to ${email}: ${resetUrl}`);
      return;
    }
    this.logger.warn(
      "[MockEmail] SMTP_HOST is not set, password reset e-mail not sent",
    );
  }

  async sendApprovalRequestEmail(
    to: string,
    account: PendingAccountSummary,
  ): Promise<void> {
    if (this.config.appEnv === "development") {
      this.logger.log(
        `[MockEmail] Approval request to ${to} for ${account.email}: ${account.approveCommand}`,
      );
      return;
    }
    this.logger.warn(
      "[MockEmail] SMTP_HOST is not set, approval request e-mail not sent",
    );
  }

  async sendAccountApprovedEmail(
    email: string,
    loginUrl: string,
  ): Promise<void> {
    if (this.config.appEnv === "development") {
      this.logger.log(`[MockEmail] Account approved to ${email}: ${loginUrl}`);
      return;
    }
    this.logger.warn(
      "[MockEmail] SMTP_HOST is not set, account approved e-mail not sent",
    );
  }
}
