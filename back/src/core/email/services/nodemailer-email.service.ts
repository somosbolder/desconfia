import { Injectable, Logger, type OnModuleInit } from "@nestjs/common";
import * as nodemailer from "nodemailer";
import type { ConfigService } from "../../config/config.service";
import type {
  IEmailService,
  PendingAccountSummary,
} from "../interfaces/email-service.interface";
import {
  type EmailTemplate,
  emailTemplates,
} from "../templates/email-templates";

/** Per-stage SMTP timeout (connect, greeting, idle socket). */
const SMTP_TIMEOUT_MS = 10_000;
/** Port 465 speaks TLS from the start. Any other port upgrades with STARTTLS. */
const IMPLICIT_TLS_PORT = 465;

@Injectable()
export class NodemailerEmailService implements IEmailService, OnModuleInit {
  private readonly logger = new Logger(NodemailerEmailService.name);
  private readonly transporter: nodemailer.Transporter;

  constructor(private readonly config: ConfigService) {
    this.transporter = nodemailer.createTransport({
      host: config.smtpHost,
      port: config.smtpPort,
      secure: config.smtpPort === IMPLICIT_TLS_PORT,
      // Nodemailer's defaults allow minutes per stage. Fail fast instead, so
      // a stuck SMTP server cannot pile up pending sends.
      connectionTimeout: SMTP_TIMEOUT_MS,
      greetingTimeout: SMTP_TIMEOUT_MS,
      socketTimeout: SMTP_TIMEOUT_MS,
      auth: config.smtpUser
        ? { user: config.smtpUser, pass: config.smtpPassword }
        : undefined,
    });
  }

  /**
   * Checks the SMTP server at boot and logs the result. It does not stop the
   * back: login keeps working when only the e-mail is down.
   */
  async onModuleInit(): Promise<void> {
    try {
      await this.transporter.verify();
      this.logger.log("SMTP connection verified");
    } catch (error) {
      this.logger.error("SMTP connection check failed", error);
    }
  }

  async sendEmailVerificationEmail(
    email: string,
    verifyUrl: string,
    expiresInMinutes: number,
  ): Promise<void> {
    const template = emailTemplates.emailVerification(
      verifyUrl,
      expiresInMinutes,
    );
    const info = await this.transporter.sendMail({
      from: this.config.emailFrom,
      to: email,
      subject: template.subject,
      html: template.html,
      text: template.text,
    });
    this.logger.log(`E-mail confirmation sent: ${info.messageId}`);
  }

  async sendPasswordResetEmail(
    email: string,
    resetUrl: string,
    expiresInMinutes: number,
  ): Promise<void> {
    const template = emailTemplates.passwordReset(resetUrl, expiresInMinutes);
    const info = await this.transporter.sendMail({
      from: this.config.emailFrom,
      to: email,
      subject: template.subject,
      html: template.html,
      text: template.text,
    });
    this.logger.log(`Password reset e-mail sent: ${info.messageId}`);
  }

  async sendApprovalRequestEmail(
    to: string,
    account: PendingAccountSummary,
  ): Promise<void> {
    const info = await this.send(to, emailTemplates.approvalRequest(account));
    this.logger.log(`Approval request e-mail sent: ${info.messageId}`);
  }

  async sendAccountApprovedEmail(
    email: string,
    loginUrl: string,
  ): Promise<void> {
    const info = await this.send(
      email,
      emailTemplates.accountApproved(loginUrl),
    );
    this.logger.log(`Account approved e-mail sent: ${info.messageId}`);
  }

  private send(to: string, template: EmailTemplate) {
    return this.transporter.sendMail({
      from: this.config.emailFrom,
      to,
      subject: template.subject,
      html: template.html,
      text: template.text,
    });
  }
}
