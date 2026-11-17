import {
  ConflictException,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import type { PinoLogger } from "nestjs-pino";
import type { AuthSessionResponseDto } from "../../../src/modules/auth/dto/auth-session-response.dto";
import { GoogleAuthService } from "../../../src/modules/auth/services/google-auth.service";
import type {
  GoogleIdentity,
  GoogleIdTokenVerifier,
} from "../../../src/modules/auth/services/google-id-token.verifier";
import type { PasswordAuthService } from "../../../src/modules/auth/services/password-auth.service";
import { Role } from "../../../src/modules/users/enums/role.enum";
import type { User } from "../../../src/modules/users/user.entity";
import type { UserService } from "../../../src/modules/users/user.service";

const SESSION = { accessToken: "access-token" } as AuthSessionResponseDto;

function setup({
  identity = { email: "contato@empresa.exemplo", emailVerified: true },
  existing = null,
  configured = true,
}: {
  identity?: GoogleIdentity | null;
  existing?: Partial<User> | null;
  configured?: boolean;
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
            ...existing,
          } as User)
        : null,
    ),
    create: jest.fn((data: Partial<User>) =>
      Promise.resolve({ id: "user-2", ...data } as User),
    ),
    markEmailVerified: jest.fn().mockResolvedValue(undefined),
  } as unknown as jest.Mocked<UserService>;

  const passwordAuthService = {
    sessionFor: jest.fn().mockResolvedValue(SESSION),
  } as unknown as jest.Mocked<PasswordAuthService>;

  const logger = {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  } as unknown as PinoLogger;

  const service = new GoogleAuthService(
    logger,
    verifier,
    userService,
    passwordAuthService,
  );
  return { service, verifier, userService, passwordAuthService };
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
    });
    expect(passwordAuthService.sessionFor).toHaveBeenCalledWith(
      expect.objectContaining({ id: "user-2" }),
    );
  });

  it("logs an existing password account in, without creating another", async () => {
    const { service, userService, passwordAuthService } = setup({
      existing: { institutionSlug: "empresa-exemplo" },
    });

    await expect(service.login("google-id-token")).resolves.toBe(SESSION);

    expect(userService.create).not.toHaveBeenCalled();
    expect(passwordAuthService.sessionFor).toHaveBeenCalledWith(
      expect.objectContaining({ id: "user-1" }),
    );
  });

  it("confirms the e-mail of an existing account that had not confirmed it", async () => {
    const { service, userService, passwordAuthService } = setup({
      existing: { isEmailVerified: false },
    });

    await service.login("google-id-token");

    expect(userService.markEmailVerified).toHaveBeenCalledWith("user-1");
    expect(passwordAuthService.sessionFor).toHaveBeenCalledWith(
      expect.objectContaining({ isEmailVerified: true }),
    );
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
