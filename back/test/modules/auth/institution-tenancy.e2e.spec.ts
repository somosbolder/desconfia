import { randomUUID } from "node:crypto";
import {
  Controller,
  Get,
  type INestApplication,
  Param,
  ValidationPipe,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Test } from "@nestjs/testing";
import { getRepositoryToken } from "@nestjs/typeorm";
import { AppModule } from "../../../src/app.module";
import { DatabaseModule } from "../../../src/core/database/database.module";
import { GameEvent } from "../../../src/modules/analytics/game-event.entity";
import { CurrentInstitutionSlug } from "../../../src/modules/auth/decorators/current-institution-slug.decorator";
import { Roles } from "../../../src/modules/auth/decorators/roles.decorator";
import { MagicLinkToken } from "../../../src/modules/auth/entities/magic-link-token.entity";
import { RefreshToken } from "../../../src/modules/auth/entities/refresh-token.entity";
import { JwtTokenType } from "../../../src/modules/auth/enums/jwt-token-type.enum";
import { ConsentType } from "../../../src/modules/consent/enums/consent-type.enum";
import { UserConsent } from "../../../src/modules/consent/user-consent.entity";
import { InviteLink } from "../../../src/modules/invite-links/invite-link.entity";
import { Role } from "../../../src/modules/users/enums/role.enum";
import { User } from "../../../src/modules/users/user.entity";
import { INSTITUTION_TERMS_VERSION } from "../../../src/shared/consent/institution-terms";

/**
 * Stand-in for the institutional data routes that #272 and #274 will add. It
 * names the institution in the path, which is the shape most likely to leak
 * another tenant's data if a handler trusted it.
 */
@Roles(Role.Institution)
@Controller("test-institution-data")
class InstitutionDataTestController {
  @Get(":institutionSlug")
  read(
    @Param("institutionSlug") requested: string,
    @CurrentInstitutionSlug() own: string,
  ) {
    return { requested, own };
  }
}

class MockDatabaseModule {}

const institutionA = {
  id: randomUUID(),
  email: "a@empresa.exemplo",
  role: Role.Institution,
  institutionSlug: "empresa-a",
  institutionName: "Empresa A",
  isActive: true,
} as User;

const institutionB = {
  id: randomUUID(),
  email: "b@empresa.exemplo",
  role: Role.Institution,
  institutionSlug: "empresa-b",
  institutionName: "Empresa B",
  isActive: true,
} as User;

const player = {
  id: randomUUID(),
  email: "player@exemplo",
  role: Role.Player,
  institutionSlug: null,
  isActive: true,
} as User;

const users = [institutionA, institutionB, player];

describe("Institution tenancy (e2e)", () => {
  let app: INestApplication;
  let url: string;
  const jwt = new JwtService();

  function tokenFor(user: User): string {
    return jwt.sign(
      {
        sub: user.id,
        email: user.email,
        role: user.role,
        type: JwtTokenType.Access,
        jti: randomUUID(),
        iss: process.env.JWT_ISSUER,
      },
      { secret: process.env.JWT_SECRET, expiresIn: "5m" },
    );
  }

  function get(path: string, user?: User) {
    return fetch(`${url}/api/v1${path}`, {
      headers: user ? { Authorization: `Bearer ${tokenFor(user)}` } : {},
    });
  }

  function post(path: string, body: unknown, user: User) {
    return fetch(`${url}/api/v1${path}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${tokenFor(user)}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
  }

  beforeAll(async () => {
    const userRepository = {
      findOne: jest.fn(
        async ({ where }: { where: { id?: string } }) =>
          users.find((user) => user.id === where.id) ?? null,
      ),
      update: jest.fn(),
    };
    const consentRepository = {
      findOne: jest.fn(async () => ({
        type: ConsentType.InstitutionTerms,
        version: INSTITUTION_TERMS_VERSION,
      })),
      create: jest.fn((row: unknown) => row),
      save: jest.fn(async (row: unknown) => row),
    };

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [InstitutionDataTestController],
    })
      .overrideModule(DatabaseModule)
      .useModule({ module: MockDatabaseModule })
      .overrideProvider(getRepositoryToken(User))
      .useValue(userRepository)
      .overrideProvider(getRepositoryToken(UserConsent))
      .useValue(consentRepository)
      .overrideProvider(getRepositoryToken(RefreshToken))
      .useValue({})
      .overrideProvider(getRepositoryToken(MagicLinkToken))
      .useValue({})
      .overrideProvider(getRepositoryToken(GameEvent))
      .useValue({})
      .overrideProvider(getRepositoryToken(InviteLink))
      .useValue({})
      .compile();

    app = moduleRef.createNestApplication({ logger: false });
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
  });

  afterAll(async () => {
    await app.close();
  });

  it("keeps the health check public", async () => {
    expect((await get("/health")).status).toBe(200);
  });

  it("refuses an institutional route without a token", async () => {
    expect((await get("/auth/institution/me")).status).toBe(401);
  });

  it("serves an institution its own profile, from the token", async () => {
    const response = await get("/auth/institution/me", institutionA);

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      id: institutionA.id,
      institutionSlug: "empresa-a",
      termsAccepted: true,
    });
  });

  it("refuses a player token on an institutional route", async () => {
    expect((await get("/auth/institution/me", player)).status).toBe(403);
  });

  it("returns 403 when institution A asks for institution B's data by path", async () => {
    const response = await get(
      "/test-institution-data/empresa-b",
      institutionA,
    );

    expect(response.status).toBe(403);
  });

  it("returns 403 when institution A names institution B in the query", async () => {
    const response = await get(
      "/auth/institution/me?institutionSlug=empresa-b",
      institutionA,
    );

    expect(response.status).toBe(403);
  });

  it("returns 403 when institution A names institution B in the body", async () => {
    const response = await post(
      "/auth/institution/terms",
      {
        termsAccepted: true,
        termsVersion: INSTITUTION_TERMS_VERSION,
        institutionSlug: "empresa-b",
      },
      institutionA,
    );

    expect(response.status).toBe(403);
  });

  it("lets institution A read its own data, with the slug taken from the token", async () => {
    const response = await get(
      "/test-institution-data/empresa-a",
      institutionA,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      requested: "empresa-a",
      own: "empresa-a",
    });
  });

  it("serves institution B its own data with B's token", async () => {
    const response = await get(
      "/test-institution-data/empresa-b",
      institutionB,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      requested: "empresa-b",
      own: "empresa-b",
    });
  });

  it("refuses a token signed with another secret", async () => {
    const forged = jwt.sign(
      {
        sub: institutionB.id,
        role: Role.Institution,
        type: JwtTokenType.Access,
        jti: randomUUID(),
        iss: process.env.JWT_ISSUER,
      },
      { secret: "not-the-secret", expiresIn: "5m" },
    );
    const response = await fetch(`${url}/api/v1/auth/institution/me`, {
      headers: { Authorization: `Bearer ${forged}` },
    });

    expect(response.status).toBe(401);
  });
});
