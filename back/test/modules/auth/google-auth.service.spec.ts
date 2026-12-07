import {
  ConflictException,
  ForbiddenException,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import type { PinoLogger } from "nestjs-pino";
import type { AuthSessionResponseDto } from "../../../src/modules/auth/dto/auth-session-response.dto";
import type { AccountApprovalService } from "../../../src/modules/auth/services/account-approval.service";
import { GoogleAuthService } from "../../../src/modules/auth/services/google-auth.service";
import type {
  GoogleIdentity,
  GoogleIdTokenVerifier,
} from "../../../src/modules/auth/services/google-id-token.verifier";
import { PasswordService } from "../../../src/modules/auth/services/password.service";
import { PasswordAuthService } from "../../../src/modules/auth/services/password-auth.service";
import type { TokenService } from "../../../src/modules/auth/services/token.service";
import type { ConsentService } from "../../../src/modules/consent/consent.service";
import { Role } from "../../../src/modules/users/enums/role.enum";
import type { User } from "../../../src/modules/users/user.entity";
import type { UserService } from "../../../src/modules/users/user.service";

const SESSION = { accessToken: "access-token" } as AuthSessionResponseDto;

function setup({
  identity = { email: "contato@empresa.exemplo", emailVerified: true },
  existing = null,
  configured = true,
  requiresApproval = false,
}: {
  identity?: GoogleIdentity | null;
  existing?: Partial<User> | null;
  configured?: boolean;
  requiresApproval?: boolean;
} = {}) {
  const verifier = {
    isConfigured: configured,
    verify: jest.fn().mockResolvedValue(identity),
  } as unknown as jest.Mocked<GoogleIdTokenVerifier>;

  const userService = {
    findByEmail: jest.fn().mockResolvedValue(
      existing
        ? ({
            id: "user-1",
            email: "contato@empresa.exemplo",
            role: Role.Institution,
            isActive: true,
            isEmailVerified: true,
            isApproved: true,
            ...existing,
          } as User)
        : null,
    ),
    create: jest.fn((data: Partial<User>) =>
      Promise.resolve({ id: "user-2", ...data } as User),
    ),
    markEmailVerified: jest.fn().mockResolvedValue(undefined),
    delete: jest.fn().mockResolvedValue(undefined),
  } as unknown as jest.Mocked<UserService>;

  const passwordAuthService = {
    sessionFor: jest.fn().mockResolvedValue(SESSION),
  } as unknown as jest.Mocked<PasswordAuthService>;

  const logger = {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  } as unknown as PinoLogger;

  const accountApprovalService = {
    approvedOnCreation: !requiresApproval,
    notifyPending: jest.fn(),
  } as unknown as jest.Mocked<AccountApprovalService>;

  const service = new GoogleAuthService(
    logger,
    verifier,
    userService,
    passwordAuthService,
    accountApprovalService,
  );
  return {
    service,
    verifier,
    userService,
    passwordAuthService,
    accountApprovalService,
  };
}

describe("GoogleAuthService", () => {
  it("creates a confirmed institution account without name or slug for a new e-mail", async () => {
    const { service, userService, passwordAuthService } = setup();

    await expect(service.login("google-id-token")).resolves.toBe(SESSION);

    expect(userService.create).toHaveBeenCalledWith({
      email: "contato@empresa.exemplo",
      role: Role.Institution,
      institutionSlug: null,
      institutionName: null,
      passwordHash: null,
      isEmailVerified: true,
      isActive: true,
      isApproved: true,
    });
    expect(passwordAuthService.sessionFor).toHaveBeenCalledWith(
      expect.objectContaining({ id: "user-2" }),
    );
  });

  it("logs a confirmed password account in, without creating another", async () => {
    const { service, userService, passwordAuthService } = setup({
      existing: { institutionSlug: "empresa-exemplo" },
    });

    await expect(service.login("google-id-token")).resolves.toBe(SESSION);

    expect(userService.create).not.toHaveBeenCalled();
    expect(userService.delete).not.toHaveBeenCalled();
    expect(passwordAuthService.sessionFor).toHaveBeenCalledWith(
      expect.objectContaining({ id: "user-1" }),
    );
  });

  it("replaces an unconfirmed account with a fresh one instead of adopting it", async () => {
    const { service, userService, passwordAuthService } = setup({
      existing: {
        isEmailVerified: false,
        institutionSlug: "empresa-exemplo",
        institutionName: "Empresa Exemplo",
        passwordHash: "hash-de-quem-cadastrou",
      },
    });

    await expect(service.login("google-id-token")).resolves.toBe(SESSION);

    expect(userService.delete).toHaveBeenCalledWith("user-1");
    expect(userService.markEmailVerified).not.toHaveBeenCalled();
    expect(userService.create).toHaveBeenCalledWith({
      email: "contato@empresa.exemplo",
      role: Role.Institution,
      institutionSlug: null,
      institutionName: null,
      passwordHash: null,
      isEmailVerified: true,
      isActive: true,
      isApproved: true,
    });
    expect(userService.delete.mock.invocationCallOrder[0]).toBeLessThan(
      userService.create.mock.invocationCallOrder[0],
    );
    expect(passwordAuthService.sessionFor).toHaveBeenCalledWith(
      expect.objectContaining({ id: "user-2" }),
    );
  });

  describe("when registration requires approval", () => {
    it("creates a new account pending, tells the Bolder and opens no session", async () => {
      const {
        service,
        userService,
        passwordAuthService,
        accountApprovalService,
      } = setup({ requiresApproval: true });

      const attempt = service.login("google-id-token");
      await expect(attempt).rejects.toBeInstanceOf(ForbiddenException);
      await expect(attempt).rejects.toMatchObject({
        response: { code: "account_pending_approval" },
      });

      expect(userService.create).toHaveBeenCalledWith(
        expect.objectContaining({ isApproved: false }),
      );
      expect(accountApprovalService.notifyPending).toHaveBeenCalledWith(
        expect.objectContaining({ id: "user-2" }),
        "google",
      );
      expect(passwordAuthService.sessionFor).not.toHaveBeenCalled();
    });

    it("refuses a pending account again without telling the Bolder twice", async () => {
      const {
        service,
        userService,
        passwordAuthService,
        accountApprovalService,
      } = setup({ requiresApproval: true, existing: { isApproved: false } });

      await expect(service.login("google-id-token")).rejects.toMatchObject({
        response: { code: "account_pending_approval" },
      });
      expect(userService.create).not.toHaveBeenCalled();
      expect(accountApprovalService.notifyPending).not.toHaveBeenCalled();
      expect(passwordAuthService.sessionFor).not.toHaveBeenCalled();
    });

    it("logs in an account the Bolder already released", async () => {
      const { service, passwordAuthService } = setup({
        requiresApproval: true,
        existing: { isApproved: true },
      });

      await expect(service.login("google-id-token")).resolves.toBe(SESSION);
      expect(passwordAuthService.sessionFor).toHaveBeenCalled();
    });
  });

  it("refuses a pending account even with approval turned off", async () => {
    const { service, passwordAuthService } = setup({
      existing: { isApproved: false },
    });

    await expect(service.login("google-id-token")).rejects.toMatchObject({
      response: { code: "account_pending_approval" },
    });
    expect(passwordAuthService.sessionFor).not.toHaveBeenCalled();
  });

  it("refuses an e-mail that belongs to a player with 409 email_in_use", async () => {
    const { service, userService, passwordAuthService } = setup({
      existing: { role: Role.Player },
    });

    const attempt = service.login("google-id-token");
    await expect(attempt).rejects.toBeInstanceOf(ConflictException);
    await expect(attempt).rejects.toMatchObject({
      response: { code: "email_in_use" },
    });
    expect(userService.create).not.toHaveBeenCalled();
    expect(passwordAuthService.sessionFor).not.toHaveBeenCalled();
  });

  it("refuses an inactive account", async () => {
    const { service, passwordAuthService } = setup({
      existing: { isActive: false },
    });

    await expect(service.login("google-id-token")).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(passwordAuthService.sessionFor).not.toHaveBeenCalled();
  });

  it.each([
    ["a token Google did not issue to our client", null],
    [
      "an e-mail Google has not verified",
      { email: "contato@empresa.exemplo", emailVerified: false },
    ],
  ])("refuses %s", async (_label, identity) => {
    const { service, userService } = setup({ identity });

    await expect(service.login("google-id-token")).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(userService.findByEmail).not.toHaveBeenCalled();
  });

  it("answers 503 when GOOGLE_CLIENT_ID is not set", async () => {
    const { service, verifier } = setup({ configured: false });

    await expect(service.login("google-id-token")).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
    expect(verifier.verify).not.toHaveBeenCalled();
  });
});

/**
 * The takeover the replacement prevents, end to end through both services
 * over one in-memory user table: someone signs up with the owner's e-mail
 * and never confirms it, then the owner logs in with Google.
 */
describe("GoogleAuthService with an account someone else left unconfirmed", () => {
  const EMAIL = "contato@empresa.exemplo";
  const SQUATTER_PASSWORD = "Senha-De-Outra-Pessoa-1";

  async function setupStore() {
    const passwordService = new PasswordService();
    const rows = new Map<string, User>();
    rows.set("squatter", {
      id: "squatter",
      email: EMAIL,
      role: Role.Institution,
      institutionSlug: "empresa-exemplo",
      institutionName: "Empresa Exemplo",
      passwordHash: await passwordService.hash(SQUATTER_PASSWORD),
      isEmailVerified: false,
      isActive: true,
      isApproved: true,
    } as User);
    const byEmail = (email: string) =>
      [...rows.values()].find((row) => row.email === email) ?? null;

    const userService = {
      findByEmail: jest.fn(async (email: string) => byEmail(email)),
      findByEmailWithPasswordHash: jest.fn(async (email: string) =>
        byEmail(email),
      ),
      create: jest.fn(async (data: Partial<User>) => {
        if (byEmail(data.email as string)) throw new Error("duplicate e-mail");
        const row = { id: "owner", ...data } as User;
        rows.set(row.id, row);
        return row;
      }),
      delete: jest.fn(async (id: string) => {
        rows.delete(id);
      }),
      markEmailVerified: jest.fn(),
      updateLastLoginAt: jest.fn(),
    } as unknown as UserService;

    const tokenService = {
      generateAccessToken: jest
        .fn()
        .mockReturnValue({ token: "access-token", jti: "jti" }),
      generateRefreshToken: jest.fn().mockResolvedValue("refresh-token"),
      accessTokenExpiresAt: jest
        .fn()
        .mockReturnValue("2026-11-18T20:00:00.000Z"),
    } as unknown as TokenService;
    const consentService = {
      hasCurrentConsent: jest.fn().mockResolvedValue(false),
    } as unknown as ConsentService;
    const logger = {
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
    } as unknown as PinoLogger;

    const accountApprovalService = {
      approvedOnCreation: true,
    } as unknown as AccountApprovalService;
    const passwordAuthService = new PasswordAuthService(
      logger,
      userService,
      passwordService,
      tokenService,
      consentService,
      {} as never,
      {} as never,
      accountApprovalService,
    );
    const verifier = {
      isConfigured: true,
      verify: jest
        .fn()
        .mockResolvedValue({ email: EMAIL, emailVerified: true }),
    } as unknown as GoogleIdTokenVerifier;
    const googleAuthService = new GoogleAuthService(
      logger,
      verifier,
      userService,
      passwordAuthService,
      accountApprovalService,
    );
    return { rows, googleAuthService, passwordAuthService };
  }

  it("deletes the old row and opens a new account without a password", async () => {
    const { rows, googleAuthService } = await setupStore();

    const session = await googleAuthService.login("google-id-token");

    expect(rows.has("squatter")).toBe(false);
    expect([...rows.values()]).toEqual([
      expect.objectContaining({
        id: "owner",
        email: EMAIL,
        passwordHash: null,
        isEmailVerified: true,
        institutionSlug: null,
        institutionName: null,
      }),
    ]);
    expect(session.user).toMatchObject({
      id: "owner",
      institutionSlug: null,
      termsAccepted: false,
    });
  });

  it("leaves the old password useless", async () => {
    const { googleAuthService, passwordAuthService } = await setupStore();

    await googleAuthService.login("google-id-token");

    await expect(
      passwordAuthService.login({ email: EMAIL, password: SQUATTER_PASSWORD }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
