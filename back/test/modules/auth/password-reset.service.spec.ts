import { UnauthorizedException } from "@nestjs/common";
import type { PinoLogger } from "nestjs-pino";
import type { ConfigService } from "../../../src/core/config/config.service";
import type { IEmailService } from "../../../src/core/email/interfaces/email-service.interface";
import { MagicLinkTokenType } from "../../../src/modules/auth/enums/magic-link-token-type.enum";
import type { AccountApprovalService } from "../../../src/modules/auth/services/account-approval.service";
import type { EmailVerificationService } from "../../../src/modules/auth/services/email-verification.service";
import type { InstitutionSlugService } from "../../../src/modules/auth/services/institution-slug.service";
import { MagicLinkService } from "../../../src/modules/auth/services/magic-link.service";
import { PasswordService } from "../../../src/modules/auth/services/password.service";
import { PasswordAuthService } from "../../../src/modules/auth/services/password-auth.service";
import { PasswordResetService } from "../../../src/modules/auth/services/password-reset.service";
import type { TokenService } from "../../../src/modules/auth/services/token.service";
import { Role } from "../../../src/modules/users/enums/role.enum";
import type { User } from "../../../src/modules/users/user.entity";
import type { UserService } from "../../../src/modules/users/user.service";
import { inMemoryTokenRepository } from "./in-memory-token-repository";

const OLD_PASSWORD = "Senha-Antiga-Empresa-1";
const NEW_PASSWORD = "Senha-Nova-Empresa-2";

function setup(userOverrides: Partial<User> = {}) {
  const passwordService = new PasswordService();
  const account: User = {
    id: "user-1",
    email: "contato@empresa.exemplo",
    role: Role.Institution,
    institutionSlug: "empresa-exemplo",
    institutionName: "Empresa Exemplo",
    passwordHash: null,
    isActive: true,
    isEmailVerified: true,
    isApproved: true,
    ...userOverrides,
  } as User;

  const userService = {
    findByEmail: jest.fn(async (email: string) =>
      email === account.email ? account : null,
    ),
    findByEmailWithPasswordHash: jest.fn(async (email: string) =>
      email === account.email ? account : null,
    ),
    setPasswordHash: jest.fn(async (_id: string, hash: string) => {
      account.passwordHash = hash;
    }),
    markEmailVerified: jest.fn(async () => {
      account.isEmailVerified = true;
    }),
    updateLastLoginAt: jest.fn(),
  } as unknown as jest.Mocked<UserService>;

  const tokenService = {
    generateAccessToken: jest
      .fn()
      .mockReturnValue({ token: "access-token", jti: "jti" }),
    generateRefreshToken: jest.fn().mockResolvedValue("refresh-token"),
    accessTokenExpiresAt: jest.fn().mockReturnValue("2026-11-16T20:00:00.000Z"),
    revokeAllUserTokens: jest.fn().mockResolvedValue(undefined),
  } as unknown as jest.Mocked<TokenService>;

  const emailService: jest.Mocked<IEmailService> = {
    sendEmailVerificationEmail: jest.fn().mockResolvedValue(undefined),
    sendPasswordResetEmail: jest.fn().mockResolvedValue(undefined),
    sendApprovalRequestEmail: jest.fn().mockResolvedValue(undefined),
    sendAccountApprovedEmail: jest.fn().mockResolvedValue(undefined),
  };

  const accountApprovalService = {
    approvedOnCreation: true,
    notifyPending: jest.fn(),
  } as unknown as jest.Mocked<AccountApprovalService>;

  const config = {
    frontendUrl: "http://localhost:3000",
    passwordResetExpirationMinutes: 30,
  } as ConfigService;

  const logger = {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  } as unknown as PinoLogger;

  const repository = inMemoryTokenRepository(() => account);
  const magicLinkService = new MagicLinkService(logger, repository as never);

  const resetService = new PasswordResetService(
    logger,
    config,
    userService,
    passwordService,
    tokenService,
    magicLinkService,
    emailService,
    accountApprovalService,
  );

  const authService = new PasswordAuthService(
    logger,
    userService,
    passwordService,
    tokenService,
    { hasCurrentConsent: jest.fn().mockResolvedValue(true) } as never,
    {} as InstitutionSlugService,
    {} as EmailVerificationService,
    accountApprovalService,
  );

  /** The raw token, read back from the link the e-mail would carry. */
  function lastLinkToken(): string {
    const [, url] = emailService.sendPasswordResetEmail.mock.calls.at(-1) ?? [];
    const token = new URL(url as string).searchParams.get("token");
    if (!token) throw new Error("No reset link sent");
    return token;
  }

  return {
    account,
    passwordService,
    userService,
    tokenService,
    emailService,
    accountApprovalService,
    repository,
    resetService,
    authService,
    lastLinkToken,
    async withPassword(password: string) {
      account.passwordHash = await passwordService.hash(password);
    },
  };
}

describe("PasswordResetService", () => {
  describe("request", () => {
    it("sends a single-use link to the front with the configured lifetime", async () => {
      const { resetService, emailService, repository, lastLinkToken } = setup();

      await resetService.request("contato@empresa.exemplo");

      const [to, url, minutes] =
        emailService.sendPasswordResetEmail.mock.calls[0];
      expect(to).toBe("contato@empresa.exemplo");
      expect(url).toMatch(/^http:\/\/localhost:3000\/reset-password\?token=/);
      expect(minutes).toBe(30);

      const [row] = repository.rows;
      expect(row.type).toBe(MagicLinkTokenType.PasswordReset);
      // Only the hash is stored, never the token the link carries.
      expect(row.token).not.toBe(lastLinkToken());
      const lifetime = row.expiresAt.getTime() - Date.now();
      expect(lifetime).toBeGreaterThan(29 * 60 * 1000);
      expect(lifetime).toBeLessThanOrEqual(30 * 60 * 1000);
    });

    it("answers the same for an e-mail without an account and sends nothing", async () => {
      const { resetService, emailService, repository } = setup();

      const known = await resetService.request("contato@empresa.exemplo");
      const unknown = await resetService.request("ninguem@empresa.exemplo");

      expect(unknown).toEqual(known);
      expect(emailService.sendPasswordResetEmail).toHaveBeenCalledTimes(1);
      expect(repository.rows).toHaveLength(1);
    });

    it("answers the same and sends nothing for a non-institution account", async () => {
      const { resetService, emailService } = setup({ role: Role.Player });

      await expect(
        resetService.request("contato@empresa.exemplo"),
      ).resolves.toEqual({ message: "Password reset requested" });
      expect(emailService.sendPasswordResetEmail).not.toHaveBeenCalled();
    });

    it("answers the same when the e-mail fails to send", async () => {
      const { resetService, emailService } = setup();
      emailService.sendPasswordResetEmail.mockRejectedValue(
        new Error("SMTP down"),
      );

      await expect(
        resetService.request("contato@empresa.exemplo"),
      ).resolves.toEqual({ message: "Password reset requested" });
    });

    it("retires the previous link when a new one is requested", async () => {
      const { resetService, lastLinkToken } = setup();

      await resetService.request("contato@empresa.exemplo");
      const first = lastLinkToken();
      await resetService.request("contato@empresa.exemplo");

      await expect(resetService.confirm(first, NEW_PASSWORD)).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });

  describe("confirm", () => {
    it("changes the password: the new one logs in and the old one no longer does", async () => {
      const { resetService, authService, withPassword, lastLinkToken } =
        setup();
      await withPassword(OLD_PASSWORD);
      await expect(
        authService.login({
          email: "contato@empresa.exemplo",
          password: OLD_PASSWORD,
        }),
      ).resolves.toMatchObject({ accessToken: "access-token" });

      await resetService.request("contato@empresa.exemplo");
      await expect(
        resetService.confirm(lastLinkToken(), NEW_PASSWORD),
      ).resolves.toEqual({ message: "Password updated" });

      await expect(
        authService.login({
          email: "contato@empresa.exemplo",
          password: OLD_PASSWORD,
        }),
      ).rejects.toThrow(UnauthorizedException);
      await expect(
        authService.login({
          email: "contato@empresa.exemplo",
          password: NEW_PASSWORD,
        }),
      ).resolves.toMatchObject({ accessToken: "access-token" });
    });

    it("revokes every refresh token of the account", async () => {
      const { resetService, tokenService, lastLinkToken } = setup();

      await resetService.request("contato@empresa.exemplo");
      await resetService.confirm(lastLinkToken(), NEW_PASSWORD);

      expect(tokenService.revokeAllUserTokens).toHaveBeenCalledWith("user-1");
    });

    it("confirms the e-mail of an account that had not confirmed it", async () => {
      const { resetService, userService, account, lastLinkToken } = setup({
        isEmailVerified: false,
      });

      await resetService.request("contato@empresa.exemplo");
      await resetService.confirm(lastLinkToken(), NEW_PASSWORD);

      expect(userService.markEmailVerified).toHaveBeenCalledWith("user-1");
      expect(account.isEmailVerified).toBe(true);
    });

    it("tells the Bolder when the reset confirms the e-mail of a pending account", async () => {
      const { resetService, accountApprovalService, lastLinkToken } = setup({
        isEmailVerified: false,
        isApproved: false,
      });

      await resetService.request("contato@empresa.exemplo");
      await resetService.confirm(lastLinkToken(), NEW_PASSWORD);

      expect(accountApprovalService.notifyPending).toHaveBeenCalledWith(
        expect.objectContaining({ id: "user-1" }),
        "password",
      );
    });

    it("does not tell the Bolder again about a pending account already confirmed", async () => {
      const { resetService, accountApprovalService, lastLinkToken } = setup({
        isApproved: false,
      });

      await resetService.request("contato@empresa.exemplo");
      await resetService.confirm(lastLinkToken(), NEW_PASSWORD);

      expect(accountApprovalService.notifyPending).not.toHaveBeenCalled();
    });

    it("refuses a link that was already used", async () => {
      const { resetService, userService, lastLinkToken } = setup();
      await resetService.request("contato@empresa.exemplo");
      const token = lastLinkToken();

      await resetService.confirm(token, NEW_PASSWORD);
      await expect(
        resetService.confirm(token, "Outra-Senha-Empresa-3"),
      ).rejects.toThrow(UnauthorizedException);
      expect(userService.setPasswordHash).toHaveBeenCalledTimes(1);
    });

    it("refuses an expired link", async () => {
      const { resetService, userService, repository, lastLinkToken } = setup();
      await resetService.request("contato@empresa.exemplo");
      repository.rows[0].expiresAt = new Date(Date.now() - 1000);

      await expect(
        resetService.confirm(lastLinkToken(), NEW_PASSWORD),
      ).rejects.toThrow(UnauthorizedException);
      expect(userService.setPasswordHash).not.toHaveBeenCalled();
    });

    it("refuses an unknown token", async () => {
      const { resetService, userService, tokenService } = setup();

      await expect(
        resetService.confirm("token-inventado", NEW_PASSWORD),
      ).rejects.toThrow(UnauthorizedException);
      expect(userService.setPasswordHash).not.toHaveBeenCalled();
      expect(tokenService.revokeAllUserTokens).not.toHaveBeenCalled();
    });

    it("refuses the link of an account deactivated after the request", async () => {
      const { resetService, account, userService, lastLinkToken } = setup();
      await resetService.request("contato@empresa.exemplo");
      account.isActive = false;

      await expect(
        resetService.confirm(lastLinkToken(), NEW_PASSWORD),
      ).rejects.toThrow(UnauthorizedException);
      expect(userService.setPasswordHash).not.toHaveBeenCalled();
    });
  });
});
