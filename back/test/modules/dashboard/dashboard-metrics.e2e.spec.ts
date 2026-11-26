import { randomUUID } from "node:crypto";
import { type INestApplication, ValidationPipe } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Test } from "@nestjs/testing";
import { getRepositoryToken } from "@nestjs/typeorm";
import { AppModule } from "../../../src/app.module";
import { DatabaseModule } from "../../../src/core/database/database.module";
import { GameEvent } from "../../../src/modules/analytics/game-event.entity";
import { MagicLinkToken } from "../../../src/modules/auth/entities/magic-link-token.entity";
import { RefreshToken } from "../../../src/modules/auth/entities/refresh-token.entity";
import { JwtTokenType } from "../../../src/modules/auth/enums/jwt-token-type.enum";
import { UserConsent } from "../../../src/modules/consent/user-consent.entity";
import {
  GROUPS_SQL,
  SAMPLE_SQL,
  STEPS_SQL,
  SUMMARY_SQL,
} from "../../../src/modules/dashboard/dashboard-metrics.sql";
import type { DashboardMetricsDto } from "../../../src/modules/dashboard/dto/dashboard-metrics.dto";
import { InviteLink } from "../../../src/modules/invite-links/invite-link.entity";
import { groupSlugFor } from "../../../src/modules/invite-links/invite-links.service";
import { Role } from "../../../src/modules/users/enums/role.enum";
import { User } from "../../../src/modules/users/user.entity";

// The route, its guards and its validation, over HTTP. The SQL itself runs
// against Postgres in dashboard-metrics.integration.spec.ts. Here the
// repository answers an empty scope and records the parameters it got.

class MockDatabaseModule {}

function account(overrides: Partial<User>): User {
  return {
    id: randomUUID(),
    email: `${randomUUID()}@empresa.exemplo`,
    role: Role.Institution,
    institutionSlug: null,
    isActive: true,
    ...overrides,
  } as User;
}

const institutionA = account({ institutionSlug: "empresa-a" });
const notOnboarded = account({ institutionSlug: null });
const player = account({ role: Role.Player });
const users = [institutionA, notOnboarded, player];

const EMPTY_ROWS = new Map<string, unknown[]>([
  [SAMPLE_SQL, [{ players: 0, sessions: 0, lastEventAt: null }]],
  [GROUPS_SQL, []],
  [STEPS_SQL, []],
  [SUMMARY_SQL, [{ startedChallenge: 0, playersWithRetry: 0 }]],
]);

describe("GET /dashboard/metrics (e2e)", () => {
  let app: INestApplication;
  let url: string;
  const queries: { sql: string; params: unknown[] }[] = [];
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

  function get(query: string, user?: User) {
    return fetch(`${url}/api/v1/dashboard/metrics${query}`, {
      headers: user ? { Authorization: `Bearer ${tokenFor(user)}` } : {},
    });
  }

  beforeAll(async () => {
    const manager = {
      query: jest.fn(async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        return EMPTY_ROWS.get(sql) ?? [];
      }),
    };
    const gameEventRepository = {
      manager: {
        transaction: jest.fn(
          async (_level: string, run: (m: typeof manager) => unknown) =>
            run(manager),
        ),
      },
    };
    const userRepository = {
      findOne: jest.fn(
        async ({ where }: { where: { id?: string } }) =>
          users.find((user) => user.id === where.id) ?? null,
      ),
    };

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideModule(DatabaseModule)
      .useModule({ module: MockDatabaseModule })
      .overrideProvider(getRepositoryToken(User))
      .useValue(userRepository)
      .overrideProvider(getRepositoryToken(UserConsent))
      .useValue({})
      .overrideProvider(getRepositoryToken(RefreshToken))
      .useValue({})
      .overrideProvider(getRepositoryToken(MagicLinkToken))
      .useValue({})
      .overrideProvider(getRepositoryToken(GameEvent))
      .useValue(gameEventRepository)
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

  beforeEach(() => {
    queries.length = 0;
  });

  it("refuses a request without a token", async () => {
    expect((await get("")).status).toBe(401);
  });

  it("refuses a player token", async () => {
    expect((await get("", player)).status).toBe(403);
  });

  it("refuses an institution that has not finished onboarding", async () => {
    expect((await get("", notOnboarded)).status).toBe(403);
    expect(queries).toEqual([]);
  });

  it("refuses another institution's slug in the query", async () => {
    expect((await get("?institutionSlug=empresa-b", institutionA)).status).toBe(
      403,
    );
    expect(queries).toEqual([]);
  });

  it("takes the institution from the token and passes the filters as parameters", async () => {
    const response = await get(
      "?from=2026-11-01&to=2026-11-30&group=equipe-1&phase=level_01",
      institutionA,
    );

    expect(response.status).toBe(200);
    const body = (await response.json()) as DashboardMetricsDto;
    expect(body.institutionSlug).toBe("empresa-a");
    expect(body.filters).toEqual({
      from: "2026-11-01",
      to: "2026-11-30",
      group: "equipe-1",
      phase: "level_01",
    });
    const sample = queries.find((q) => q.sql === SAMPLE_SQL);
    expect(sample?.params).toEqual([
      "empresa-a",
      "2026-11-01",
      "2026-11-30",
      "America/Sao_Paulo",
      "level_01",
      "equipe-1",
    ]);
    // Every query is scoped to the institution of the token.
    for (const query of queries.filter((q) => q.params.length > 0)) {
      expect(query.params[0]).toBe("empresa-a");
    }
  });

  it("hides every number but the sample size in an insufficient scope", async () => {
    const response = await get("", institutionA);

    expect(response.status).toBe(200);
    const body = (await response.json()) as DashboardMetricsDto;
    expect(body.lastEventAt).toBeNull();
    expect(body.sample).toEqual({
      players: 0,
      sessions: 0,
      insufficient: true,
      minimum: 10,
    });
    // Below the minimum sample only the sample size leaves the back.
    expect(body.summary).toEqual({
      uniquePlayers: 0,
      sessions: 0,
      playersWithRetry: null,
      playersWithRetryRate: null,
    });
    expect(body.phases).toEqual([]);
    expect(body.challenges).toEqual([]);
    expect(body.funnel).toEqual([]);
  });

  it("filters by the longest group slug an invite link can have", async () => {
    // `groupSlugFor` cuts the slug of a group name at 64 characters.
    const group = groupSlugFor(`Equipe ${"z".repeat(70)}`);
    expect(group).toHaveLength(64);

    const response = await get(`?group=${group}`, institutionA);

    expect(response.status).toBe(200);
    const body = (await response.json()) as DashboardMetricsDto;
    expect(body.filters.group).toBe(group);
    const sample = queries.find((q) => q.sql === SAMPLE_SQL);
    expect(sample?.params.at(-1)).toBe(group);
  });

  it.each([
    ["a malformed date", "?from=01-11-2026"],
    ["a date that does not exist", "?from=2026-02-30"],
    ["from after to", "?from=2026-11-10&to=2026-11-01"],
    ["a malformed phase", "?phase=fase-1"],
    ["a malformed group", "?group=Equipe%201"],
    ["a group over 64 characters", `?group=${"a".repeat(65)}`],
    ["an unknown filter", "?dateRange=all-time"],
  ])("answers 400 to %s", async (_case, query) => {
    expect((await get(query, institutionA)).status).toBe(400);
    expect(queries).toEqual([]);
  });
});
