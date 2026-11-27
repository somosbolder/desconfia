import { randomUUID } from "node:crypto";
import { ConflictException, NotFoundException } from "@nestjs/common";
import { DataSource } from "typeorm";
import { entities } from "../../../src/core/database/data-source";
import { GameEvent } from "../../../src/modules/analytics/game-event.entity";
import { EventsService } from "../../../src/modules/events/events.service";
import { gameEventBodySchema } from "../../../src/modules/events/game-event-body.schema";
import { InviteLink } from "../../../src/modules/invite-links/invite-link.entity";
import { InviteLinksService } from "../../../src/modules/invite-links/invite-links.service";
import { User } from "../../../src/modules/users/user.entity";
import { UserService } from "../../../src/modules/users/user.service";
import { validEvents } from "../../modules/events/fixtures";
import {
  GAMEPLATE_MIGRATIONS,
  migrationClasses,
  V1_MIGRATIONS,
} from "./migration-files";

// Runs the migrations against a real, disposable Postgres. CI has no
// Postgres, so this suite only runs when TEST_DATABASE_URL is set. The
// database is wiped at the start and at the end, so the suite refuses any
// database whose name does not end in _test. A TEST_DATABASE_URL copied from
// DATABASE_URL fails here instead of wiping the dev or staging database.
const databaseUrl = process.env.TEST_DATABASE_URL;
if (databaseUrl && !new URL(databaseUrl).pathname.endsWith("_test")) {
  throw new Error(
    "TEST_DATABASE_URL must point to a database whose name ends in _test",
  );
}
const describeWithDatabase = databaseUrl ? describe : describe.skip;

const PROGRESSION_TABLES = [
  "badge",
  "user_badge",
  "user_collectible",
  "user_progress",
  "user_score",
];

function createDataSource(timestamps: string[]): DataSource {
  return new DataSource({
    type: "postgres",
    url: databaseUrl,
    entities,
    migrations: migrationClasses(timestamps),
    migrationsTableName: "migrations",
    migrationsTransactionMode: "each",
  });
}

// Tables, columns, constraints, indexes and enum types of the public schema,
// sorted so column order does not matter.
async function schemaSnapshot(dataSource: DataSource): Promise<unknown> {
  const [columns, constraints, indexes, enums] = await Promise.all([
    dataSource.query(
      `SELECT table_name, column_name, data_type, udt_name, is_nullable,
              column_default
         FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name <> 'migrations'
        ORDER BY table_name, column_name`,
    ),
    dataSource.query(
      `SELECT c.conrelid::regclass::text AS table_name, c.conname,
              pg_get_constraintdef(c.oid) AS definition
         FROM pg_constraint c
         JOIN pg_namespace n ON n.oid = c.connamespace
        WHERE n.nspname = 'public'
          AND c.conrelid <> '"migrations"'::regclass
        ORDER BY 1, 2`,
    ),
    dataSource.query(
      `SELECT tablename, indexname, indexdef FROM pg_indexes
        WHERE schemaname = 'public' AND tablename <> 'migrations'
        ORDER BY 1, 2`,
    ),
    dataSource.query(
      `SELECT t.typname, array_agg(e.enumlabel ORDER BY e.enumsortorder) AS labels
         FROM pg_type t
         JOIN pg_enum e ON e.enumtypid = t.oid
         JOIN pg_namespace n ON n.oid = t.typnamespace
        WHERE n.nspname = 'public'
        GROUP BY t.typname
        ORDER BY 1`,
    ),
  ]);
  return { columns, constraints, indexes, enums };
}

describeWithDatabase("migrations against Postgres", () => {
  let dataSource: DataSource;
  let gameplateSchema: unknown;

  async function insertEvent(values: {
    eventId?: string;
    institutionSlug?: string | null;
    groupSlug?: string | null;
    type?: string;
    timestamp?: string;
  }) {
    return dataSource.query(
      `INSERT INTO "game_event"
        ("eventId", "userId", "sessionId", "type", "schemaVersion",
         "contentVersion", "institutionSlug", "groupSlug", "timestamp")
       VALUES ($1, 'player-1', 'session-1', $2, 1, '2026.11.0', $3, $4, $5)
       ON CONFLICT ("eventId") DO NOTHING
       RETURNING "id"`,
      [
        values.eventId ?? randomUUID(),
        values.type ?? "phase.started",
        values.institutionSlug ?? null,
        values.groupSlug ?? null,
        values.timestamp ?? new Date().toISOString(),
      ],
    );
  }

  async function createInstitution(slug: string | null): Promise<string> {
    const [row] = await dataSource.query(
      `INSERT INTO "user" ("email", "institutionSlug", "institutionName")
       VALUES ($1, $2, 'Empresa Exemplo') RETURNING "id"`,
      [`contato+${randomUUID()}@empresa.exemplo`, slug],
    );
    return row.id;
  }

  async function createLink(slug: string, group: string): Promise<string> {
    const [row] = await dataSource.query(
      `INSERT INTO "invite_link" ("institutionSlug", "groupSlug", "groupName")
       VALUES ($1, $2, $2) RETURNING "id"`,
      [slug, group],
    );
    return row.id;
  }

  async function tableNames(): Promise<string[]> {
    const rows: { table_name: string }[] = await dataSource.query(
      `SELECT table_name FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name <> 'migrations'
        ORDER BY table_name`,
    );
    return rows.map((r) => r.table_name);
  }

  async function columnNames(table: string): Promise<string[]> {
    const rows: { column_name: string }[] = await dataSource.query(
      `SELECT column_name FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = $1
        ORDER BY column_name`,
      [table],
    );
    return rows.map((r) => r.column_name);
  }

  async function pendingSchemaChanges(): Promise<string[]> {
    const pending = await dataSource.driver.createSchemaBuilder().log();
    return pending.upQueries.map((q) => q.query);
  }

  beforeAll(async () => {
    // First the gameplate migrations alone, to record the schema the v1
    // migrations must return to when reverted.
    const gameplate = createDataSource(GAMEPLATE_MIGRATIONS);
    await gameplate.initialize();
    await gameplate.dropDatabase();
    await gameplate.runMigrations();
    gameplateSchema = await schemaSnapshot(gameplate);
    await gameplate.destroy();

    dataSource = createDataSource([...GAMEPLATE_MIGRATIONS, ...V1_MIGRATIONS]);
    await dataSource.initialize();
    await dataSource.runMigrations();
  });

  afterAll(async () => {
    if (!dataSource?.isInitialized) return;
    await dataSource.dropDatabase();
    await dataSource.destroy();
  });

  beforeEach(async () => {
    await dataSource.query(
      `TRUNCATE "game_event", "invite_link", "user" CASCADE`,
    );
    await createInstitution("empresa-a");
    await createInstitution("empresa-b");
  });

  describe("on an empty database", () => {
    it("runs the gameplate migrations in order, then the v1 ones", async () => {
      const rows: { timestamp: string }[] = await dataSource.query(
        `SELECT "timestamp"::text AS "timestamp" FROM "migrations" ORDER BY "id"`,
      );
      expect(rows.map((r) => r.timestamp)).toEqual([
        ...GAMEPLATE_MIGRATIONS,
        ...V1_MIGRATIONS,
      ]);
    });

    it("leaves no difference between the entities and the migrated schema", async () => {
      expect(await pendingSchemaChanges()).toEqual([]);
    });

    it("keeps the progression tables, which no entity maps", async () => {
      const tables = await tableNames();
      for (const table of [...PROGRESSION_TABLES, "invite_link"]) {
        expect(tables).toContain(table);
      }
      expect(await columnNames("invite_link")).toEqual([
        "createdAt",
        "groupName",
        "groupSlug",
        "id",
        "institutionSlug",
      ]);
    });
  });

  describe("account approval", () => {
    it("keeps an account written without isApproved released", async () => {
      const id = await createInstitution("empresa-c");
      const [row] = await dataSource.query(
        `SELECT "isApproved" FROM "user" WHERE "id" = $1`,
        [id],
      );
      expect(row.isApproved).toBe(true);
    });
  });

  describe("idempotency by eventId", () => {
    it("stores a resent event once", async () => {
      const eventId = randomUUID();
      expect(await insertEvent({ eventId })).toHaveLength(1);
      expect(await insertEvent({ eventId })).toHaveLength(0);
      const [{ count }] = await dataSource.query(
        `SELECT count(*)::int AS count FROM "game_event" WHERE "eventId" = $1`,
        [eventId],
      );
      expect(count).toBe(1);
    });

    it("rejects a duplicate eventId without ON CONFLICT", async () => {
      const eventId = randomUUID();
      await insertEvent({ eventId });
      await expect(
        dataSource.query(
          `INSERT INTO "game_event"
            ("eventId", "userId", "sessionId", "type", "schemaVersion",
             "contentVersion", "timestamp")
           VALUES ($1, 'p', 's', 't', 1, 'v', now())`,
          [eventId],
        ),
      ).rejects.toThrow(/UQ_game_event_event_id/);
    });

    it("accepts an event type that no enum lists", async () => {
      expect(await insertEvent({ type: "supervision.submitted" })).toHaveLength(
        1,
      );
    });

    it("rejects an event without a player", async () => {
      await expect(
        dataSource.query(
          `INSERT INTO "game_event"
            ("eventId", "sessionId", "type", "schemaVersion",
             "contentVersion", "timestamp")
           VALUES ($1, 'session-1', 'phase.started', 1, '2026.11.0', now())`,
          [randomUUID()],
        ),
      ).rejects.toThrow(/userId/);
    });
  });

  describe("filter by institutionSlug", () => {
    beforeEach(async () => {
      await createLink("empresa-a", "equipe-1");
      await createLink("empresa-b", "equipe-1");
      await insertEvent({
        institutionSlug: "empresa-a",
        groupSlug: "equipe-1",
        timestamp: "2026-11-10T12:00:00Z",
      });
      await insertEvent({
        institutionSlug: "empresa-a",
        groupSlug: "equipe-1",
        timestamp: "2026-10-01T12:00:00Z",
      });
      await insertEvent({
        institutionSlug: "empresa-b",
        groupSlug: "equipe-1",
        timestamp: "2026-11-10T12:00:00Z",
      });
      await insertEvent({ timestamp: "2026-11-10T12:00:00Z" });
    });

    it("returns only the events of one institution in the period", async () => {
      const rows = await dataSource.query(
        `SELECT "institutionSlug", "groupSlug" FROM "game_event"
          WHERE "institutionSlug" = $1 AND "timestamp" >= $2`,
        ["empresa-a", "2026-11-01T00:00:00Z"],
      );
      expect(rows).toEqual([
        { institutionSlug: "empresa-a", groupSlug: "equipe-1" },
      ]);
    });

    it("can answer that filter from the institutionSlug and timestamp index", async () => {
      await dataSource.transaction(async (manager) => {
        await manager.query("SET LOCAL enable_seqscan = off");
        const plan: { "QUERY PLAN": string }[] = await manager.query(
          `EXPLAIN SELECT "id" FROM "game_event"
            WHERE "institutionSlug" = 'empresa-a'
              AND "timestamp" >= '2026-11-01T00:00:00Z'`,
        );
        expect(plan.map((p) => p["QUERY PLAN"]).join("\n")).toContain(
          "IDX_game_event_institution_slug_timestamp",
        );
      });
    });

    it("rejects an institution without a group", async () => {
      await expect(
        insertEvent({ institutionSlug: "empresa-a" }),
      ).rejects.toThrow(/CHK_game_event_attribution/);
    });
  });

  describe("invite_link and the institution account", () => {
    it("rejects the same group twice for one institution", async () => {
      await createLink("empresa-a", "equipe-1");
      await createLink("empresa-b", "equipe-1");
      await expect(createLink("empresa-a", "equipe-1")).rejects.toThrow(
        /UQ_invite_link_institution_slug_group_slug/,
      );
    });

    it("rejects a link for an institution that does not exist", async () => {
      await expect(createLink("empresa-x", "equipe-1")).rejects.toThrow(
        /FK_invite_link_institution_slug/,
      );
    });

    it("rejects two accounts with the same institution slug", async () => {
      await expect(createInstitution("empresa-a")).rejects.toThrow(
        /UQ_user_institution_slug/,
      );
    });

    it("allows many accounts that have not finished onboarding", async () => {
      await createInstitution(null);
      await createInstitution(null);
      const [{ count }] = await dataSource.query(
        `SELECT count(*)::int AS count FROM "user"
          WHERE "institutionSlug" IS NULL`,
      );
      expect(count).toBe(2);
    });

    it("blocks a slug change while the institution has links", async () => {
      await createLink("empresa-a", "equipe-1");
      await expect(
        dataSource.query(
          `UPDATE "user" SET "institutionSlug" = 'empresa-c'
            WHERE "institutionSlug" = 'empresa-a'`,
        ),
      ).rejects.toThrow(/FK_invite_link_institution_slug/);
    });

    // The database alone keeps the events. UserService.delete removes them
    // in the same transaction, as docs/tecnico/dicionario-de-dados.md says.
    it("deletes the links with the account and keeps the events", async () => {
      await createLink("empresa-a", "equipe-1");
      await createLink("empresa-b", "equipe-1");
      await insertEvent({
        institutionSlug: "empresa-a",
        groupSlug: "equipe-1",
      });
      await dataSource.query(
        `DELETE FROM "user" WHERE "institutionSlug" = 'empresa-a'`,
      );
      expect(
        await dataSource.query(`SELECT "institutionSlug" FROM "invite_link"`),
      ).toEqual([{ institutionSlug: "empresa-b" }]);
      expect(
        await dataSource.query(
          `SELECT "institutionSlug", "groupSlug" FROM "game_event"`,
        ),
      ).toEqual([{ institutionSlug: "empresa-a", groupSlug: "equipe-1" }]);
    });

    // #353: the slug of a deleted account can go to a new one, which must
    // not inherit the players of the old one.
    it("deletes the account, its links, tokens, consents and events in UserService.delete", async () => {
      const [account] = await dataSource.query(
        `SELECT "id" FROM "user" WHERE "institutionSlug" = 'empresa-a'`,
      );
      await createLink("empresa-a", "equipe-1");
      await createLink("empresa-b", "equipe-1");
      await dataSource.query(
        `INSERT INTO "user_consent" ("userId", "type", "version")
         VALUES ($1, 'institution_terms', '2026-11-01')`,
        [account.id],
      );
      await dataSource.query(
        `INSERT INTO "refresh_token" ("token", "userId", "expiresAt")
         VALUES ('hash-refresh', $1, now() + interval '1 day')`,
        [account.id],
      );
      await dataSource.query(
        `INSERT INTO "magic_link_token" ("token", "type", "userId", "expiresAt")
         VALUES ('hash-reset', 'password_reset', $1, now() + interval '1 day')`,
        [account.id],
      );
      for (const group of ["equipe-1", "equipe-2"]) {
        await insertEvent({ institutionSlug: "empresa-a", groupSlug: group });
      }
      await insertEvent({
        institutionSlug: "empresa-b",
        groupSlug: "equipe-1",
      });
      await insertEvent({});

      const userService = new UserService(
        { info: jest.fn() } as never,
        dataSource.getRepository(User),
      );
      await userService.delete(account.id);

      for (const table of [
        "user_consent",
        "refresh_token",
        "magic_link_token",
      ]) {
        const [{ count }] = await dataSource.query(
          `SELECT count(*)::int AS count FROM "${table}" WHERE "userId" = $1`,
          [account.id],
        );
        expect({ table, count }).toEqual({ table, count: 0 });
      }
      expect(
        await dataSource.query(`SELECT "institutionSlug" FROM "invite_link"`),
      ).toEqual([{ institutionSlug: "empresa-b" }]);
      expect(
        await dataSource.query(
          `SELECT "institutionSlug" FROM "game_event"
            ORDER BY "institutionSlug" NULLS LAST`,
        ),
      ).toEqual([{ institutionSlug: "empresa-b" }, { institutionSlug: null }]);

      // A new account takes the freed slug and sees none of the old events.
      await createInstitution("empresa-a");
      const [{ count }] = await dataSource.query(
        `SELECT count(*)::int AS count FROM "game_event"
          WHERE "institutionSlug" = 'empresa-a'`,
      );
      expect(count).toBe(0);
    });

    it("keeps the events when the account deletion fails", async () => {
      const [account] = await dataSource.query(
        `SELECT "id" FROM "user" WHERE "institutionSlug" = 'empresa-a'`,
      );
      await insertEvent({
        institutionSlug: "empresa-a",
        groupSlug: "equipe-1",
      });
      // A trigger that fails the DELETE on "user" after the events are gone
      // shows that both run in one transaction.
      await dataSource.query(
        `CREATE FUNCTION fail_user_delete() RETURNS trigger AS $$
         BEGIN RAISE EXCEPTION 'user delete failed'; END $$ LANGUAGE plpgsql`,
      );
      await dataSource.query(
        `CREATE TRIGGER fail_user_delete BEFORE DELETE ON "user"
         FOR EACH ROW EXECUTE FUNCTION fail_user_delete()`,
      );
      try {
        const userService = new UserService(
          { info: jest.fn() } as never,
          dataSource.getRepository(User),
        );
        await expect(userService.delete(account.id)).rejects.toThrow(
          /user delete failed/,
        );
      } finally {
        await dataSource.query(`DROP TRIGGER fail_user_delete ON "user"`);
        await dataSource.query(`DROP FUNCTION fail_user_delete()`);
      }
      const [{ count }] = await dataSource.query(
        `SELECT count(*)::int AS count FROM "game_event"
          WHERE "institutionSlug" = 'empresa-a'`,
      );
      expect(count).toBe(1);
    });

    it("creates accounts as institution, without the player profile", async () => {
      const [row] = await dataSource.query(
        `SELECT "role" FROM "user" WHERE "institutionSlug" = 'empresa-a'`,
      );
      expect(row.role).toBe("institution");
      const columns = await columnNames("user");
      for (const column of [
        "nickname",
        "firstName",
        "lastName",
        "dateOfBirth",
      ]) {
        expect(columns).not.toContain(column);
      }
    });
  });

  describe("invite links through InviteLinksService", () => {
    let service: InviteLinksService;

    beforeEach(() => {
      service = new InviteLinksService(dataSource.getRepository(InviteLink));
    });

    it("stores the name and the derived slug, and refuses the same slug", async () => {
      const link = await service.create("empresa-a", "Equipe de Vendas");
      expect(link).toMatchObject({
        institutionSlug: "empresa-a",
        groupSlug: "equipe-de-vendas",
        groupName: "Equipe de Vendas",
      });
      await expect(
        Promise.all([
          service.create("empresa-a", "Equipe 2"),
          service.create("empresa-a", "equipe 2"),
        ]),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(
        (await service.list("empresa-a")).map((row) => row.groupSlug).sort(),
      ).toEqual(["equipe-2", "equipe-de-vendas"]);
    });

    it("stores a link of the longest institution slug, past 64 characters", async () => {
      const longSlug = `${"a".repeat(100)}-1a2b`;
      await createInstitution(longSlug);

      const link = await service.create(longSlug, `Equipe ${"z".repeat(57)}`);

      expect(link.institutionSlug).toBe(longSlug);
      expect(link.groupSlug).toHaveLength(64);
      expect(
        await service.exists({
          institutionSlug: longSlug,
          groupSlug: link.groupSlug,
        }),
      ).toBe(true);
    });

    it("deletes only a link of the given institution", async () => {
      const id = await createLink("empresa-b", "equipe-1");
      await expect(service.delete(id, "empresa-a")).rejects.toBeInstanceOf(
        NotFoundException,
      );
      await service.delete(id, "empresa-b");
      expect(await service.list("empresa-b")).toEqual([]);
    });
  });

  // Last on purpose: it reverts the schema and migrates up again.
  describe("ingestion through EventsService", () => {
    let service: EventsService;

    beforeEach(() => {
      service = new EventsService(
        dataSource.getRepository(GameEvent),
        dataSource.getRepository(InviteLink),
      );
    });

    it("stores the event once and attributes a known invite pair", async () => {
      await createLink("empresa-a", "equipe-1");
      const body = gameEventBodySchema.parse(validEvents.supervision_submit());
      const cookies = {
        userId: randomUUID(),
        invite: { institutionSlug: "empresa-a", groupSlug: "equipe-1" },
      };
      expect(await service.ingest(body, cookies)).toBe(true);
      expect(await service.ingest(body, cookies)).toBe(false);

      const rows = await dataSource.query(
        `SELECT "userId", "sessionId", "type", "schemaVersion",
                "contentVersion", "institutionSlug", "groupSlug", "metadata",
                "timestamp"
           FROM "game_event" WHERE "eventId" = $1`,
        [body.eventId],
      );
      expect(rows).toEqual([
        {
          userId: cookies.userId,
          sessionId: body.sessionId,
          type: "supervision_submit",
          schemaVersion: 1,
          contentVersion: body.contentVersion,
          institutionSlug: "empresa-a",
          groupSlug: "equipe-1",
          metadata: body.metadata,
          timestamp: new Date(body.timestamp),
        },
      ]);
    });

    it("leaves an unknown pair null", async () => {
      await createLink("empresa-a", "equipe-1");
      const body = gameEventBodySchema.parse(validEvents.clue_open());
      const userId = randomUUID();
      await service.ingest(body, {
        userId,
        invite: { institutionSlug: "empresa-a", groupSlug: "equipe-9" },
      });
      const [row] = await dataSource.query(
        `SELECT "userId", "institutionSlug", "groupSlug" FROM "game_event"
          WHERE "eventId" = $1`,
        [body.eventId],
      );
      expect(row).toEqual({
        userId,
        institutionSlug: null,
        groupSlug: null,
      });
    });
  });

  describe("revert of the v1 migrations", () => {
    it("returns to the gameplate schema, keeps the rows and migrates up again", async () => {
      await createLink("empresa-a", "equipe-1");
      await insertEvent({
        institutionSlug: "empresa-a",
        groupSlug: "equipe-1",
        type: "level.started",
      });

      for (const _ of V1_MIGRATIONS) {
        await dataSource.undoLastMigration();
      }

      expect(await schemaSnapshot(dataSource)).toEqual(gameplateSchema);
      const events = await dataSource.query(
        `SELECT "type"::text AS "type" FROM "game_event"`,
      );
      expect(events).toEqual([{ type: "level.started" }]);
      const [{ count }] = await dataSource.query(
        `SELECT count(*)::int AS count FROM "user"`,
      );
      expect(count).toBe(2);

      // The v1 migration adds NOT NULL columns to game_event without a
      // default, so it runs on an empty table only.
      await dataSource.query(`TRUNCATE "game_event"`);
      await dataSource.runMigrations();
      expect(await pendingSchemaChanges()).toEqual([]);
    });
  });
});
