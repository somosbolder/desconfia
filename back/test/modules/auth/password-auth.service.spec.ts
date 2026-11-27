import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  UnauthorizedException,
} from "@nestjs/common";
import type { PinoLogger } from "nestjs-pino";
import type { AccountApprovalService } from "../../../src/modules/auth/services/account-approval.service";
import type { EmailVerificationService } from "../../../src/modules/auth/services/email-verification.service";
import type { InstitutionSlugService } from "../../../src/modules/auth/services/institution-slug.service";
import type { PasswordService } from "../../../src/modules/auth/services/password.service";
import {
  PasswordAuthService,
  STALE_UNVERIFIED_ACCOUNT_MS,
} from "../../../src/modules/auth/services/password-auth.service";
import type { TokenService } from "../../../src/modules/auth/services/token.service";
import type { ConsentService } from "../../../src/modules/consent/consent.service";
import { ConsentType } from "../../../src/modules/consent/enums/consent-type.enum";
import { Role } from "../../../src/modules/users/enums/role.enum";
import type { User } from "../../../src/modules/users/user.entity";
import type { UserService } from "../../../src/modules/users/user.service";
import { INSTITUTION_TERMS_VERSION } from "../../../src/shared/consent/institution-terms";

function buildService({ requiresApproval = false } = {}) {
  const userService = {
    findByEmail: jest.fn().mockResolvedValue(null),
    findByEmailWithPasswordHash: jest.fn(),
    create: jest.fn((data: Partial<User>) =>
      Promise.resolve({ id: "user-1", ...data } as User),
    ),
    updateLastLoginAt: jest.fn(),
    delete: jest.fn().mockResolvedValue(undefined),
  } as unknown as jest.Mocked<UserService>;

  const passwordService = {
    hash: jest.fn().mockResolvedValue("hashed"),
    verify: jest.fn(),
  } as unknown as jest.Mocked<PasswordService>;

  const tokenService = {
    generateAccessToken: jest
      .fn()
      .mockReturnValue({ token: "access-token", jti: "jti" }),
    generateRefreshToken: jest.fn().mockResolvedValue("refresh-token"),
    accessTokenExpiresAt: jest.fn().mockReturnValue("2026-11-11T20:00:00.000Z"),
    revokeRefreshToken: jest.fn(),
  } as unknown as jest.Mocked<TokenService>;

  const consentService = {
    record: jest.fn().mockResolvedValue(undefined),
    hasCurrentConsent: jest.fn().mockResolvedValue(true),
  } as unknown as jest.Mocked<ConsentService>;

  const institutionSlugService = {
    uniqueSlugFor: jest.fn().mockResolvedValue("empresa-centro"),
  } as unknown as jest.Mocked<InstitutionSlugService>;

  const emailVerificationService = {
    sendTo: jest.fn().mockResolvedValue(undefined),
  } as unknown as jest.Mocked<EmailVerificationService>;

  const accountApprovalService = {
    approvedOnCreation: !requiresApproval,
    notifyPending: jest.fn(),
  } as unknown as jest.Mocked<AccountApprovalService>;

  const logger = {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  } as unknown as PinoLogger;

  const service = new PasswordAuthService(
    logger,
    userService,
    passwordService,
    tokenService,
    consentService,
    institutionSlugService,
    emailVerificationService,
    accountApprovalService,
  );

  return {
    service,
    userService,
    passwordService,
    tokenService,
    consentService,
    institutionSlugService,
    emailVerificationService,
    accountApprovalService,
  };
}

const registerDto = {
  email: "contato@empresa.exemplo",
  password: "Correct-Horse-Battery-Staple9",
  institutionName: "  Empresa Centro ",
  termsAccepted: true as const,
  termsVersion: INSTITUTION_TERMS_VERSION,
};

function institutionUser(overrides: Partial<User> = {}): User {
  return {
    id: "user-1",
    email: "contato@empresa.exemplo",
    role: Role.Institution,
    institutionSlug: "empresa-centro",
    institutionName: "Empresa Centro",
    passwordHash: "hashed",
    isActive: true,
    isEmailVerified: true,
    isApproved: true,
    createdAt: new Date(),
    ...overrides,
  } as User;
}

describe("PasswordAuthService", () => {
  describe("register", () => {
    it("creates an institution account with a server-derived slug", async () => {
      const { service, userService, institutionSlugService } = buildService();

      await expect(service.register(registerDto)).resolves.toEqual({
        message: "Registration received",
        approvalRequired: false,
      });

      expect(institutionSlugService.uniqueSlugFor).toHaveBeenCalledWith(
        "Empresa Centro",
      );
      expect(userService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          email: registerDto.email,
          role: Role.Institution,
          institutionName: "Empresa Centro",
          institutionSlug: "empresa-centro",
          passwordHash: "hashed",
          isActive: true,
          isEmailVerified: false,
          isApproved: true,
        }),
      );
    });

    it("creates the account pending when registration requires approval", async () => {
      const { service, userService, emailVerificationService } = buildService({
        requiresApproval: true,
      });

      await expect(service.register(registerDto)).resolves.toEqual({
        message: "Registration received",
        approvalRequired: true,
      });

      expect(userService.create).toHaveBeenCalledWith(
        expect.objectContaining({ isApproved: false }),
      );
      // The e-mail still has to be confirmed first.
      expect(emailVerificationService.sendTo).toHaveBeenCalled();
    });

    it("mails the e-mail confirmation link to the new account", async () => {
      const { service, emailVerificationService } = buildService();

      await service.register(registerDto);

      expect(emailVerificationService.sendTo).toHaveBeenCalledWith(
        expect.objectContaining({ id: "user-1", email: registerDto.email }),
      );
    });

    it("records the terms acceptance with the version the client saw", async () => {
      const { service, consentService } = buildService();

      await service.register(registerDto);

      expect(consentService.record).toHaveBeenCalledWith(
        "user-1",
        ConsentType.InstitutionTerms,
        INSTITUTION_TERMS_VERSION,
      );
    });

    it("refuses an outdated terms version before touching the database", async () => {
      const { service, userService } = buildService();

      await expect(
        service.register({ ...registerDto, termsVersion: "2020-01-01" }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(userService.findByEmail).not.toHaveBeenCalled();
    });

    it("refuses an e-mail with a confirmed account without writing or mailing", async () => {
      const { service, userService, consentService, emailVerificationService } =
        buildService();
      userService.findByEmail.mockResolvedValue(
        institutionUser({ createdAt: new Date("2020-01-01") }),
      );

      const attempt = service.register(registerDto);
      await expect(attempt).rejects.toBeInstanceOf(ConflictException);
      await expect(attempt).rejects.toMatchObject({
        response: { code: "email_unavailable" },
      });
      expect(userService.delete).not.toHaveBeenCalled();
      expect(userService.create).not.toHaveBeenCalled();
      expect(consentService.record).not.toHaveBeenCalled();
      expect(emailVerificationService.sendTo).not.toHaveBeenCalled();
    });

    it("refuses an e-mail with an unconfirmed account younger than 24 hours", async () => {
      const { service, userService, emailVerificationService } = buildService();
      userService.findByEmail.mockResolvedValue(
        institutionUser({
          isEmailVerified: false,
          createdAt: new Date(
            Date.now() - STALE_UNVERIFIED_ACCOUNT_MS + 60_000,
          ),
        }),
      );

      await expect(service.register(registerDto)).rejects.toBeInstanceOf(
        ConflictException,
      );
      expect(userService.delete).not.toHaveBeenCalled();
      expect(userService.create).not.toHaveBeenCalled();
      expect(emailVerificationService.sendTo).not.toHaveBeenCalled();
    });

    it("replaces an unconfirmed account older than 24 hours with the new one", async () => {
      const {
        service,
        userService,
        institutionSlugService,
        emailVerificationService,
      } = buildService();
      userService.findByEmail.mockResolvedValue(
        institutionUser({
          id: "stale-user",
          isEmailVerified: false,
          createdAt: new Date(
            Date.now() - STALE_UNVERIFIED_ACCOUNT_MS - 60_000,
          ),
        }),
      );

      await expect(service.register(registerDto)).resolves.toEqual({
        message: "Registration received",
        approvalRequired: false,
      });

      expect(userService.delete).toHaveBeenCalledWith("stale-user");
      // The slug is picked after the delete, so the old account's slug is free.
      expect(userService.delete.mock.invocationCallOrder[0]).toBeLessThan(
        institutionSlugService.uniqueSlugFor.mock.invocationCallOrder[0],
      );
      expect(userService.create).toHaveBeenCalledWith(
        expect.objectContaining({ email: registerDto.email }),
      );
      expect(emailVerificationService.sendTo).toHaveBeenCalledWith(
        expect.objectContaining({ id: "user-1" }),
      );
    });
  });

  describe("login", () => {
    it("returns tokens and the profile for a valid institution", async () => {
      const { service, userService, passwordService } = buildService();
      userService.findByEmailWithPasswordHash.mockResolvedValue(
        institutionUser(),
      );
      passwordService.verify.mockResolvedValue(true);

      const result = await service.login({
        email: "contato@empresa.exemplo",
        password: "Correct-Horse-Battery-Staple9",
      });

      expect(result).toEqual({
        redirectTo: "/institution",
        accessToken: "access-token",
        accessTokenExpiresAt: "2026-11-11T20:00:00.000Z",
        refreshToken: "refresh-token",
        user: {
          id: "user-1",
          email: "contato@empresa.exemplo",
          role: Role.Institution,
          institutionSlug: "empresa-centro",
          institutionName: "Empresa Centro",
          termsAccepted: true,
        },
      });
      expect(userService.updateLastLoginAt).toHaveBeenCalledWith("user-1");
    });

    it("refuses an account with an unconfirmed email with a 403 after the right password", async () => {
      const { service, userService, passwordService, tokenService } =
        buildService();
      userService.findByEmailWithPasswordHash.mockResolvedValue(
        institutionUser({ isEmailVerified: false }),
      );
      passwordService.verify.mockResolvedValue(true);

      const attempt = service.login({
        email: "contato@empresa.exemplo",
        password: "x",
      });
      await expect(attempt).rejects.toBeInstanceOf(ForbiddenException);
      await expect(attempt).rejects.toMatchObject({
        response: { code: "email_not_verified" },
      });
      expect(tokenService.generateAccessToken).not.toHaveBeenCalled();
    });

    it("refuses an account pending approval with a 403 after the right password", async () => {
      const { service, userService, passwordService, tokenService } =
        buildService();
      userService.findByEmailWithPasswordHash.mockResolvedValue(
        institutionUser({ isApproved: false }),
      );
      passwordService.verify.mockResolvedValue(true);

      const attempt = service.login({
        email: "contato@empresa.exemplo",
        password: "x",
      });
      await expect(attempt).rejects.toBeInstanceOf(ForbiddenException);
      await expect(attempt).rejects.toMatchObject({
        response: { code: "account_pending_approval" },
      });
      expect(tokenService.generateAccessToken).not.toHaveBeenCalled();
      expect(userService.updateLastLoginAt).not.toHaveBeenCalled();
    });

    it("asks for the e-mail confirmation before saying the account is pending", async () => {
      const { service, userService, passwordService } = buildService();
      userService.findByEmailWithPasswordHash.mockResolvedValue(
        institutionUser({ isEmailVerified: false, isApproved: false }),
      );
      passwordService.verify.mockResolvedValue(true);

      await expect(
        service.login({ email: "contato@empresa.exemplo", password: "x" }),
      ).rejects.toMatchObject({ response: { code: "email_not_verified" } });
    });

    it("answers a wrong password with the generic 401 even when the account is pending", async () => {
      const { service, userService, passwordService } = buildService();
      userService.findByEmailWithPasswordHash.mockResolvedValue(
        institutionUser({ isApproved: false }),
      );
      passwordService.verify.mockResolvedValue(false);

      await expect(
        service.login({ email: "contato@empresa.exemplo", password: "nope" }),
      ).rejects.toThrow(new UnauthorizedException("Invalid email or password"));
    });

    it("answers a wrong password with the generic 401 even when the email is unconfirmed", async () => {
      const { service, userService, passwordService } = buildService();
      userService.findByEmailWithPasswordHash.mockResolvedValue(
        institutionUser({ isEmailVerified: false }),
      );
      passwordService.verify.mockResolvedValue(false);

      await expect(
        service.login({ email: "contato@empresa.exemplo", password: "nope" }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it.each([
      ["an unknown email", null],
      ["a player account", institutionUser({ role: Role.Player })],
      ["an inactive account", institutionUser({ isActive: false })],
      [
        "an account without a password",
        institutionUser({ passwordHash: null }),
      ],
    ])("refuses %s with a generic 401", async (_label, user) => {
      const { service, userService, tokenService } = buildService();
      userService.findByEmailWithPasswordHash.mockResolvedValue(user);

      await expect(
        service.login({ email: "contato@empresa.exemplo", password: "x" }),
      ).rejects.toThrow(new UnauthorizedException("Invalid email or password"));
      expect(tokenService.generateAccessToken).not.toHaveBeenCalled();
    });

    it("refuses a wrong password with the same generic 401", async () => {
      const { service, userService, passwordService, tokenService } =
        buildService();
      userService.findByEmailWithPasswordHash.mockResolvedValue(
        institutionUser(),
      );
      passwordService.verify.mockResolvedValue(false);

      await expect(
        service.login({ email: "contato@empresa.exemplo", password: "nope" }),
      ).rejects.toThrow(new UnauthorizedException("Invalid email or password"));
      expect(tokenService.generateRefreshToken).not.toHaveBeenCalled();
    });

    it("carries a missing terms acceptance into the profile", async () => {
      const { service, userService, passwordService, consentService } =
        buildService();
      userService.findByEmailWithPasswordHash.mockResolvedValue(
        institutionUser(),
      );
      passwordService.verify.mockResolvedValue(true);
      consentService.hasCurrentConsent.mockResolvedValue(false);

      const result = await service.login({
        email: "contato@empresa.exemplo",
        password: "x",
      });
      expect(result.user.termsAccepted).toBe(false);
    });
  });

  describe("logout", () => {
    it("revokes the refresh token on logout", async () => {
      const { service, tokenService } = buildService();

      await expect(service.logout("refresh")).resolves.toEqual({
        success: true,
      });
      expect(tokenService.revokeRefreshToken).toHaveBeenCalledWith("refresh");
    });
  });
});
