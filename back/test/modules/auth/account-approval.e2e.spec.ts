import { randomUUID } from "node:crypto";
import { type INestApplication, ValidationPipe } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { getRepositoryToken } from "@nestjs/typeorm";
import { AppModule } from "../../../src/app.module";
import { DatabaseModule } from "../../../src/core/database/database.module";
import { EMAIL_SERVICE } from "../../../src/core/email/email.constants";
import type { IEmailService } from "../../../src/core/email/interfaces/email-service.interface";
import { GameEvent } from "../../../src/modules/analytics/game-event.entity";
import { MagicLinkToken } from "../../../src/modules/auth/entities/magic-link-token.entity";
import { RefreshToken } from "../../../src/modules/auth/entities/refresh-token.entity";
import { AccountApprovalService } from "../../../src/modules/auth/services/account-approval.service";
import { GoogleIdTokenVerifier } from "../../../src/modules/auth/services/google-id-token.verifier";
import { ConsentService } from "../../../src/modules/consent/consent.service";
import { UserConsent } from "../../../src/modules/consent/user-consent.entity";
import { InviteLink } from "../../../src/modules/invite-links/invite-link.entity";
import { Role } from "../../../src/modules/users/enums/role.enum";
import { User } from "../../../src/modules/users/user.entity";
import { UserService } from "../../../src/modules/users/user.service";
import { INSTITUTION_TERMS_VERSION } from "../../../src/shared/consent/institution-terms";
import { inMemoryTokenRepository } from "./in-memory-token-repository";

class MockDatabaseModule {}

/** The UserService calls the auth flows make, over a Map. */
class InMemoryUsers {
  readonly rows = new Map<string, User>();

  private byEmail(email: string): User | null {
    return [...this.rows.values()].find((u) => u.email === email) ?? null;
  }

  async findByEmail(email: string) {
    return this.byEmail(email);
  }
  async findByEmailWithPasswordHash(email: string) {
    return this.byEmail(email);
  }
  async findById(id: string) {
    return this.rows.get(id) ?? null;
  }
  async findByInstitutionSlug(slug: string) {
    return (
      [...this.rows.values()].find((u) => u.institutionSlug === slug) ?? null
    );
  }
  async create(data: Partial<User>) {
    const user = {
      id: randomUUID(),
      createdAt: new Date(),
      lastLoginAt: null,
      ...data,
    } as User;
    this.rows.set(user.id, user);
    return user;
  }
  async delete(id: string) {
    this.rows.delete(id);
  }
  async markEmailVerified(id: string) {
    this.patch(id, { isEmailVerified: true });
  }
  async markApproved(id: string) {
    this.patch(id, { isApproved: true });
  }
  async setPasswordHash(id: string, passwordHash: string) {
    this.patch(id, { passwordHash });
  }
  async updateLastLoginAt(id: string) {
    this.patch(id, { lastLoginAt: new Date() });
  }
  async findPendingApproval() {
    return [...this.rows.values()].filter(
      (u) => u.role === Role.Institution && !u.isApproved,
    );
  }
  async findUnverifiedCreatedBefore() {
    return [];
  }

  private patch(id: string, values: Partial<User>) {
    const user = this.rows.get(id);
    if (user) Object.assign(user, values);
  }
}

const APPROVAL_EMAIL = "time@bolder.exemplo";
const PASSWORD = "Correct-Horse-Battery-Staple9";

describe("Institution account approval (e2e)", () => {
  let app: INestApplication;
  let url: string;
  let users: InMemoryUsers;
  let emailService: jest.Mocked<IEmailService>;

  function post(path: string, body: unknown) {
    return fetch(`${url}/api/v1${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  }

  function lastConfirmationToken(): string {
    const [, link] =
      emailService.sendEmailVerificationEmail.mock.calls.at(-1) ?? [];
    const token = new URL(link as string).searchParams.get("token");
    if (!token) throw new Error("No confirmation link sent");
    return token;
  }

  beforeAll(async () => {
    const previous = {
      REGISTRATION_REQUIRES_APPROVAL:
        process.env.REGISTRATION_REQUIRES_APPROVAL,
      REGISTRATION_APPROVAL_EMAIL: process.env.REGISTRATION_APPROVAL_EMAIL,
    };
    process.env.REGISTRATION_REQUIRES_APPROVAL = "true";
    process.env.REGISTRATION_APPROVAL_EMAIL = APPROVAL_EMAIL;

    users = new InMemoryUsers();
    emailService = {
      sendEmailVerificationEmail: jest.fn().mockResolvedValue(undefined),
      sendPasswordResetEmail: jest.fn().mockResolvedValue(undefined),
      sendApprovalRequestEmail: jest.fn().mockResolvedValue(undefined),
      sendAccountApprovedEmail: jest.fn().mockResolvedValue(undefined),
    };

    try {
      const moduleFixture = await Test.createTestingModule({
        imports: [AppModule],
      })
        .overrideModule(DatabaseModule)
        .useModule({ module: MockDatabaseModule })
        .overrideProvider(UserService)
        .useValue(users)
        .overrideProvider(ConsentService)
        .useValue({
          record: jest.fn().mockResolvedValue(undefined),
          hasCurrentConsent: jest.fn().mockResolvedValue(true),
        })
        .overrideProvider(EMAIL_SERVICE)
        .useValue(emailService)
        .overrideProvider(GoogleIdTokenVerifier)
        .useValue({
          isConfigured: true,
          // The test sends the e-mail as the ID token.
          verify: async (idToken: string) => ({
            email: idToken,
            emailVerified: true,
          }),
        })
        .overrideProvider(getRepositoryToken(MagicLinkToken))
        .useValue(inMemoryTokenRepository((id) => users.rows.get(id) as User))
        .overrideProvider(getRepositoryToken(RefreshToken))
        .useValue({
          create: (data: Partial<RefreshToken>) => data,
          save: async (data: Partial<RefreshToken>) => data,
          update: async () => ({ affected: 0 }),
        })
        // Every user call goes through the UserService above.
        .overrideProvider(getRepositoryToken(User))
        .useValue({})
        .overrideProvider(getRepositoryToken(GameEvent))
        .useValue({})
        .overrideProvider(getRepositoryToken(InviteLink))
        .useValue({})
        .overrideProvider(getRepositoryToken(UserConsent))
        .useValue({})
        .compile();

      app = moduleFixture.createNestApplication({ logger: false });
      app.setGlobalPrefix("api/v1");
      app.useGlobalPipes(
        new ValidationPipe({
          transform: true,
          whitelist: true,
          forbidNonWhitelisted: true,
        }),
      );
      await app.listen(0);
      url = await app.getUrl();
    } finally {
      for (const [key, value] of Object.entries(previous)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    }
  });

  afterAll(async () => {
    await app?.close();
  });

  it("keeps a password account out of the dashboard until the Bolder releases it", async () => {
    const email = "contato@empresa.exemplo";

    const register = await post("/auth/password/register", {
      email,
      password: PASSWORD,
      institutionName: "Empresa Exemplo",
      termsAccepted: true,
      termsVersion: INSTITUTION_TERMS_VERSION,
    });
    expect(register.status).toBe(200);
    expect(await register.json()).toMatchObject({ approvalRequired: true });
    // No notice yet: an address nobody confirms is purged in 24 hours.
    expect(emailService.sendApprovalRequestEmail).not.toHaveBeenCalled();

    const confirm = await post("/auth/password/verify-email/confirm", {
      token: lastConfirmationToken(),
    });
    expect(confirm.status).toBe(200);
    expect(await confirm.json()).toEqual({
      message: "E-mail verified",
      approvalRequired: true,
    });
    expect(emailService.sendApprovalRequestEmail).toHaveBeenCalledWith(
      APPROVAL_EMAIL,
      expect.objectContaining({
        email,
        institutionName: "Empresa Exemplo",
        via: "password",
        approveCommand: `npm run institution:approve:prod -- ${email}`,
      }),
    );

    const pending = await post("/auth/password/login", {
      email,
      password: PASSWORD,
    });
    expect(pending.status).toBe(403);
    expect(await pending.json()).toMatchObject({
      code: "account_pending_approval",
    });

    await expect(app.get(AccountApprovalService).approve(email)).resolves.toBe(
      "approved",
    );
    expect(emailService.sendAccountApprovedEmail).toHaveBeenCalledWith(
      email,
      expect.stringMatching(/\/login$/),
    );

    const released = await post("/auth/password/login", {
      email,
      password: PASSWORD,
    });
    expect(released.status).toBe(200);
    expect(await released.json()).toMatchObject({
      accessToken: expect.any(String),
      user: { email },
    });
  });

  it("keeps a Google account out of the dashboard until the Bolder releases it", async () => {
    const email = "google@empresa.exemplo";

    const first = await post("/auth/google/login", { idToken: email });
    expect(first.status).toBe(403);
    expect(await first.json()).toMatchObject({
      code: "account_pending_approval",
    });
    expect(emailService.sendApprovalRequestEmail).toHaveBeenCalledWith(
      APPROVAL_EMAIL,
      expect.objectContaining({ email, via: "google" }),
    );

    const again = await post("/auth/google/login", { idToken: email });
    expect(again.status).toBe(403);

    await app.get(AccountApprovalService).approve(email);

    const released = await post("/auth/google/login", { idToken: email });
    expect(released.status).toBe(200);
    expect(await released.json()).toMatchObject({
      accessToken: expect.any(String),
      user: { email, institutionSlug: null },
    });
  });

  it("lets an account created before the mode was on log in", async () => {
    const email = "antiga@empresa.exemplo";
    await users.create({
      email,
      role: Role.Institution,
      isActive: true,
      isEmailVerified: true,
      isApproved: true,
    });

    const response = await post("/auth/google/login", { idToken: email });
    expect(response.status).toBe(200);
  });
});
