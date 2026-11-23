import { randomUUID } from "node:crypto";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { getRepositoryToken } from "@nestjs/typeorm";
import { AppModule } from "../src/app.module";
import { DatabaseModule } from "../src/core/database/database.module";
import { GameEvent } from "../src/modules/analytics/game-event.entity";
import { MagicLinkToken } from "../src/modules/auth/entities/magic-link-token.entity";
import { RefreshToken } from "../src/modules/auth/entities/refresh-token.entity";
import { UserConsent } from "../src/modules/consent/user-consent.entity";
import { InviteLink } from "../src/modules/invite-links/invite-link.entity";
import { User } from "../src/modules/users/user.entity";

type StoredEvent = {
  eventId: string;
  userId: string | null;
  sessionId: string;
  type: string;
  schemaVersion: number;
  contentVersion: string;
  institutionSlug: string | null;
  groupSlug: string | null;
  metadata: Record<string, unknown>;
  timestamp: string;
};

/**
 * Stands in for the game_event repository. It runs the one INSERT the
 * service sends, with the same unique eventId. The SQL itself runs against
 * Postgres in migrations.integration.spec.ts.
 */
export class FakeGameEvents {
  readonly rows = new Map<string, StoredEvent>();
  readonly statements: string[] = [];

  async query(sql: string, params: unknown[]): Promise<{ id: string }[]> {
    this.statements.push(sql);
    const [
      eventId,
      userId,
      sessionId,
      type,
      schemaVersion,
      contentVersion,
      institutionSlug,
      groupSlug,
      metadata,
      timestamp,
    ] = params as [
      string,
      string | null,
      string,
      string,
      number,
      string,
      string | null,
      string | null,
      string,
      string,
    ];
    if (this.rows.has(eventId)) return [];
    this.rows.set(eventId, {
      eventId,
      userId,
      sessionId,
      type,
      schemaVersion,
      contentVersion,
      institutionSlug,
      groupSlug,
      metadata: JSON.parse(metadata),
      timestamp,
    });
    return [{ id: `row-${this.rows.size}` }];
  }
}

type LinkWhere = Partial<
  Pick<InviteLink, "id" | "institutionSlug" | "groupSlug">
>;

function matches(link: InviteLink, where: LinkWhere): boolean {
  return Object.entries(where).every(
    ([key, value]) => link[key as keyof LinkWhere] === value,
  );
}

/**
 * Stands in for the invite_link repository, with the calls the services
 * send. The unique pair and the foreign key run against Postgres in
 * migrations.integration.spec.ts.
 */
export class FakeInviteLinks {
  readonly rows: InviteLink[] = [];
  private clock = 0;

  add(institutionSlug: string, groupSlug: string, groupName = groupSlug) {
    return this.insert({ institutionSlug, groupSlug, groupName });
  }

  clear() {
    this.rows.length = 0;
  }

  private insert(row: Partial<InviteLink>): InviteLink {
    this.clock += 1;
    const link = {
      id: randomUUID(),
      createdAt: new Date(Date.UTC(2026, 10, 1, 0, 0, this.clock)),
      ...row,
    } as InviteLink;
    this.rows.push(link);
    return link;
  }

  async existsBy(where: LinkWhere): Promise<boolean> {
    return this.rows.some((link) => matches(link, where));
  }

  async find({
    where,
  }: {
    where: LinkWhere;
    order?: unknown;
  }): Promise<InviteLink[]> {
    return this.rows
      .filter((link) => matches(link, where))
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  create(row: Partial<InviteLink>): Partial<InviteLink> {
    return row;
  }

  async save(row: Partial<InviteLink>): Promise<InviteLink> {
    return this.insert(row);
  }

  async delete(where: LinkWhere): Promise<{ affected: number }> {
    const before = this.rows.length;
    const kept = this.rows.filter((link) => !matches(link, where));
    this.rows.splice(0, this.rows.length, ...kept);
    return { affected: before - kept.length };
  }
}

class MockDatabaseModule {}

export type TestApp = {
  app: INestApplication;
  url: string;
  gameEvents: FakeGameEvents;
  inviteLinks: FakeInviteLinks;
};

/**
 * The whole AppModule with the database replaced by the fakes above.
 * `users` are the accounts an access token can resolve to.
 */
export async function createTestApp(
  env: Record<string, string> = {},
  users: User[] = [],
): Promise<TestApp> {
  const previous = Object.fromEntries(
    Object.keys(env).map((key) => [key, process.env[key]]),
  );
  Object.assign(process.env, env);
  const gameEvents = new FakeGameEvents();
  const inviteLinks = new FakeInviteLinks();
  try {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideModule(DatabaseModule)
      .useModule({ module: MockDatabaseModule })
      .overrideProvider(getRepositoryToken(GameEvent))
      .useValue(gameEvents)
      .overrideProvider(getRepositoryToken(InviteLink))
      .useValue(inviteLinks)
      .overrideProvider(getRepositoryToken(User))
      .useValue({
        findOne: async ({ where }: { where: { id?: string } }) =>
          users.find((user) => user.id === where.id) ?? null,
      })
      .overrideProvider(getRepositoryToken(RefreshToken))
      .useValue({})
      .overrideProvider(getRepositoryToken(MagicLinkToken))
      .useValue({})
      .overrideProvider(getRepositoryToken(UserConsent))
      .useValue({})
      .compile();

    const app = moduleFixture.createNestApplication({ logger: false });
    app.setGlobalPrefix("api/v1");
    await app.listen(0);
    return { app, url: await app.getUrl(), gameEvents, inviteLinks };
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}
