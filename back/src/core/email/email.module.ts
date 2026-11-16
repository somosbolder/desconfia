import { Module } from "@nestjs/common";
import { ConfigService } from "../config/config.service";
import { EMAIL_SERVICE } from "./email.constants";
import { MockEmailService } from "./services/mock-email.service";
import { NodemailerEmailService } from "./services/nodemailer-email.service";

/**
 * Real SMTP when SMTP_HOST is set, the logging mock otherwise. The gameplate
 * picked with EMAIL_PROVIDER and was tied to Gmail; here the SMTP server is
 * whatever the environment points at.
 */
@Module({
  providers: [
    {
      provide: EMAIL_SERVICE,
      useFactory: (config: ConfigService) =>
        config.smtpHost
          ? new NodemailerEmailService(config)
          : new MockEmailService(config),
      inject: [ConfigService],
    },
  ],
  exports: [EMAIL_SERVICE],
})
export class EmailModule {}
