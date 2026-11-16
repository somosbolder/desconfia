import { UnauthorizedException } from "@nestjs/common";
import type { PinoLogger } from "nestjs-pino";
import { FindOperator } from "typeorm";
import type { ConfigService } from "../../../src/core/config/config.service";
import type { IEmailService } from "../../../src/core/email/interfaces/email-service.interface";
import type { MagicLinkToken } from "../../../src/modules/auth/entities/magic-link-token.entity";
import { MagicLinkTokenType } from "../../../src/modules/auth/enums/magic-link-token-type.enum";
import type { InstitutionSlugService } from "../../../src/modules/auth/services/institution-slug.service";
import { MagicLinkService } from "../../../src/modules/auth/services/magic-link.service";
import { PasswordService } from "../../../src/modules/auth/services/password.service";
import { PasswordAuthService } from "../../../src/modules/auth/services/password-auth.service";
import { PasswordResetService } from "../../../src/modules/auth/services/password-reset.service";
import type { TokenService } from "../../../src/modules/auth/services/token.service";
import { Role } from "../../../src/modules/users/enums/role.enum";
import type { User } from "../../../src/modules/users/user.entity";
import type { UserService } from "../../../src/modules/users/user.service";

const OLD_PASSWORD = "Senha-Antiga-Empresa-1";
const NEW_PASSWORD = "Senha-Nova-Empresa-2";

/**
 * Just enough of a TypeORM repository for MagicLinkService: equality,
 * `user: { id }`, IsNull() and MoreThan() in the update criteria. The
 * conditional update is what makes a token single-use, so the fake has to
 * honour it rather than always report a hit.
 */
function inMemoryTokenRepository(resolveUser: (id: string) => User) {
  const rows: MagicLinkToken[] = [];

  function matches(row: MagicLinkToken, criteria: Record<string, unknown>) {
    return Object.entries(criteria).every(([key, expected]) => {
      const actual = (row as unknown as Record<string, unknown>)[key];
      if (key === "user") {
        return row.user.id === (expected as { id: string }).id;
      }
      if (expected instanceof FindOperator) {
        if (expected.type === "isNull") return actual === null;
        if (expected.type === "moreThan") {
          return (actual as Date) > (expected.value as Date);
        }
        throw new Error(`Unsupported operator ${expected.type}`);
      }
      return actual === expected;
    });
  }

  return {
    rows,
    create: (data: Partial<MagicLinkToken>) =>
      ({ usedAt: null, ...data }) as MagicLinkToken,
    save: async (row: MagicLinkToken) => {
      rows.push({ ...row, id: `token-${rows.length + 1}` });
      return row;
    },
    // Loads the user, as `relations: ["user"]` does.
    findOne: async ({ where }: { where: Record<string, unknown> }) => {
      const row = rows.find((candidate) => matches(candidate, where));
      return row ? { ...row, user: resolveUser(row.user.id) } : null;
    },
    update: async (
      criteria: Record<string, unknown>,
      patch: Partial<MagicLinkToken>,
    ) => {
      const hits = rows.filter((row) => matches(row, criteria));
      for (const row of hits) Object.assign(row, patch);
      return { affected: hits.length };
    },
  };
}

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
    isEmailVerified: false,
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
    sendPasswordResetEmail: jest.fn().mockResolvedValue(undefined),
  };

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
  );

  const authService = new PasswordAuthService(
    logger,
    userService,
    passwordService,
    tokenService,
    { hasCurrentConsent: jest.fn().mockResolvedValue(true) } as never,
    {} as InstitutionSlugService,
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
