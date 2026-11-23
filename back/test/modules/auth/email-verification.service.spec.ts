import { UnauthorizedException } from "@nestjs/common";
import type { PinoLogger } from "nestjs-pino";
import type { ConfigService } from "../../../src/core/config/config.service";
import type { IEmailService } from "../../../src/core/email/interfaces/email-service.interface";
import { MagicLinkTokenType } from "../../../src/modules/auth/enums/magic-link-token-type.enum";
import { EmailVerificationService } from "../../../src/modules/auth/services/email-verification.service";
import { MagicLinkService } from "../../../src/modules/auth/services/magic-link.service";
import { Role } from "../../../src/modules/users/enums/role.enum";
import type { User } from "../../../src/modules/users/user.entity";
import type { UserService } from "../../../src/modules/users/user.service";
import { inMemoryTokenRepository } from "./in-memory-token-repository";

function setup(userOverrides: Partial<User> = {}) {
  const account: User = {
    id: "user-1",
    email: "contato@empresa.exemplo",
    role: Role.Institution,
    institutionSlug: "empresa-exemplo",
    institutionName: "Empresa Exemplo",
    isActive: true,
    isEmailVerified: false,
    ...userOverrides,
  } as User;

  const userService = {
    findByEmail: jest.fn(async (email: string) =>
      email === account.email ? account : null,
    ),
    markEmailVerified: jest.fn(async () => {
      account.isEmailVerified = true;
    }),
  } as unknown as jest.Mocked<UserService>;

  const emailService: jest.Mocked<IEmailService> = {
    sendEmailVerificationEmail: jest.fn().mockResolvedValue(undefined),
    sendPasswordResetEmail: jest.fn().mockResolvedValue(undefined),
  };

  const config = {
    frontendUrl: "http://localhost:3000",
    emailVerificationExpirationMinutes: 1440,
  } as ConfigService;

  const logger = {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  } as unknown as PinoLogger;

  const repository = inMemoryTokenRepository(() => account);
  const magicLinkService = new MagicLinkService(logger, repository as never);
  const service = new EmailVerificationService(
    logger,
    config,
    userService,
    magicLinkService,
    emailService,
  );

  function lastLinkToken(): string {
    const [, url] =
      emailService.sendEmailVerificationEmail.mock.calls.at(-1) ?? [];
    const token = new URL(url as string).searchParams.get("token");
    if (!token) throw new Error("No confirmation link sent");
    return token;
  }

  return {
    account,
    userService,
    emailService,
    repository,
    service,
    lastLinkToken,
  };
}

describe("EmailVerificationService", () => {
  describe("sendTo", () => {
    it("mails a single-use link to /verify-email with the configured lifetime", async () => {
      const { service, account, emailService, repository } = setup();

      await service.sendTo(account);

      expect(emailService.sendEmailVerificationEmail).toHaveBeenCalledWith(
        "contato@empresa.exemplo",
        expect.stringMatching(/^http:\/\/localhost:3000\/verify-email\?token=/),
        1440,
      );
      expect(repository.rows).toHaveLength(1);
      expect(repository.rows[0].type).toBe(MagicLinkTokenType.Verification);
    });

    it.each([
      ["a confirmed account", { isEmailVerified: true }],
      ["an inactive account", { isActive: false }],
      ["a player account", { role: Role.Player }],
    ])("sends nothing to %s", async (_label, overrides) => {
      const { service, account, emailService } = setup(overrides);

      await service.sendTo(account);

      expect(emailService.sendEmailVerificationEmail).not.toHaveBeenCalled();
    });

    it("does not fail when the e-mail fails to send", async () => {
      const { service, account, emailService } = setup();
      emailService.sendEmailVerificationEmail.mockRejectedValue(
        new Error("SMTP down"),
      );

      await expect(service.sendTo(account)).resolves.toBeUndefined();
    });
  });

  describe("request", () => {
    it("answers the same for an unknown e-mail and sends nothing", async () => {
      const { service, emailService } = setup();

      await expect(service.request("outra@empresa.exemplo")).resolves.toEqual({
        message: "Verification e-mail requested",
      });
      expect(emailService.sendEmailVerificationEmail).not.toHaveBeenCalled();
    });

    it("retires the previous link when a new one is requested", async () => {
      const { service, lastLinkToken } = setup();

      await service.request("contato@empresa.exemplo");
      const first = lastLinkToken();
      await service.request("contato@empresa.exemplo");

      await expect(service.confirm(first)).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
      await expect(service.confirm(lastLinkToken())).resolves.toEqual({
        message: "E-mail verified",
      });
    });
  });

  describe("confirm", () => {
    it("marks the e-mail as confirmed", async () => {
      const { service, account, userService, lastLinkToken } = setup();
      await service.sendTo(account);

      await expect(service.confirm(lastLinkToken())).resolves.toEqual({
        message: "E-mail verified",
      });
      expect(userService.markEmailVerified).toHaveBeenCalledWith("user-1");
      expect(account.isEmailVerified).toBe(true);
    });

    it("refuses a link that was already used", async () => {
      const { service, account, lastLinkToken } = setup();
      await service.sendTo(account);
      const token = lastLinkToken();
      await service.confirm(token);

      await expect(service.confirm(token)).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
    });

    it("refuses an expired link", async () => {
      const { service, account, repository, lastLinkToken } = setup();
      await service.sendTo(account);
      repository.rows[0].expiresAt = new Date(Date.now() - 1000);

      await expect(service.confirm(lastLinkToken())).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
    });

    it("refuses an unknown token", async () => {
      const { service } = setup();

      await expect(service.confirm("nope")).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
    });

    it("does not accept a password reset token", async () => {
      const { service, repository, account, lastLinkToken } = setup();
      await service.sendTo(account);
      repository.rows[0].type = MagicLinkTokenType.PasswordReset;

      await expect(service.confirm(lastLinkToken())).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
    });
  });
});
