import { DataSource, type EntityMetadata } from "typeorm";
import { entities } from "../../../src/core/database/data-source";
import { GameEvent } from "../../../src/modules/analytics/game-event.entity";
import { InviteLink } from "../../../src/modules/invite-links/invite-link.entity";
import { User } from "../../../src/modules/users/user.entity";
import {
  GAMEPLATE_MIGRATIONS,
  migrationFileNames,
  migrationTimestamp,
  V1_MIGRATIONS,
} from "./migration-files";

// Builds the entity metadata without opening a connection, so this runs in
// CI without Postgres. The schema against a real database is covered by
// migrations.integration.spec.ts.
async function buildMetadata(): Promise<DataSource> {
  const dataSource = new DataSource({
    type: "postgres",
    url: "postgresql://unused@localhost:1/unused",
    entities,
  });
  await (
    dataSource as unknown as { buildMetadatas(): Promise<void> }
  ).buildMetadatas();
  return dataSource;
}

function columnNames(metadata: EntityMetadata, names: string[]): string[] {
  return names.map((name) => {
    const column = metadata.findColumnWithPropertyName(name);
    if (!column) throw new Error(`missing column ${name}`);
    return column.databaseName;
  });
}

describe("migration files", () => {
  it("are the gameplate migrations in order, then the v1 ones after them", () => {
    expect(migrationFileNames().map(migrationTimestamp)).toEqual([
      ...GAMEPLATE_MIGRATIONS,
      ...V1_MIGRATIONS,
    ]);
  });
});

describe("database schema", () => {
  let dataSource: DataSource;

  beforeAll(async () => {
    dataSource = await buildMetadata();
  });

  it("maps only the v1 tables, not the progression ones", () => {
    const tables = dataSource.entityMetadatas.map((m) => m.tableName).sort();
    expect(tables).toEqual([
      "game_event",
      "invite_link",
      "magic_link_token",
      "refresh_token",
      "user",
      "user_consent",
    ]);
  });

  describe("game_event", () => {
    let metadata: EntityMetadata;

    beforeAll(() => {
      metadata = dataSource.getMetadata(GameEvent);
    });

    it("has a unique, required eventId so a resent event is stored once", () => {
      const eventId = metadata.findColumnWithPropertyName("eventId");
      expect(eventId?.type).toBe("uuid");
      expect(eventId?.isNullable).toBe(false);
      const unique = metadata.uniques.find(
        (u) => u.name === "UQ_game_event_event_id",
      );
      expect(unique?.columns).toEqual([eventId]);
    });

    it("stores sessionId, schemaVersion and contentVersion on every event", () => {
      for (const name of ["sessionId", "schemaVersion", "contentVersion"]) {
        expect(metadata.findColumnWithPropertyName(name)?.isNullable).toBe(
          false,
        );
      }
      expect(metadata.findColumnWithPropertyName("schemaVersion")?.type).toBe(
        "int",
      );
    });

    it("keeps type as varchar so a new event needs no migration", () => {
      expect(metadata.findColumnWithPropertyName("type")?.type).toBe("varchar");
    });

    it("copies the invite link slugs instead of referencing the link", () => {
      expect(metadata.foreignKeys).toEqual([]);
      for (const name of ["institutionSlug", "groupSlug"]) {
        expect(metadata.findColumnWithPropertyName(name)?.isNullable).toBe(
          true,
        );
      }
    });

    it("indexes institutionSlug and timestamp for the dashboard queries", () => {
      const index = metadata.indices.find(
        (i) => i.name === "IDX_game_event_institution_slug_timestamp",
      );
      expect(index?.columns.map((c) => c.databaseName)).toEqual(
        columnNames(metadata, ["institutionSlug", "timestamp"]),
      );
    });
  });

  describe("invite_link", () => {
    let metadata: EntityMetadata;

    beforeAll(() => {
      metadata = dataSource.getMetadata(InviteLink);
    });

    it("makes (institutionSlug, groupSlug) unique, with no index repeating it", () => {
      const unique = metadata.uniques.find(
        (u) => u.name === "UQ_invite_link_institution_slug_group_slug",
      );
      expect(unique?.columns.map((c) => c.databaseName)).toEqual(
        columnNames(metadata, ["institutionSlug", "groupSlug"]),
      );
      expect(metadata.indices.filter((i) => !i.isUnique)).toEqual([]);
    });

    it("belongs to the institution account and is deleted with it", () => {
      expect(metadata.foreignKeys).toHaveLength(1);
      const [foreignKey] = metadata.foreignKeys;
      expect(foreignKey.referencedEntityMetadata.target).toBe(User);
      expect(foreignKey.columnNames).toEqual(["institutionSlug"]);
      expect(foreignKey.referencedColumnNames).toEqual(["institutionSlug"]);
      expect(foreignKey.onDelete).toBe("CASCADE");
    });
  });

  describe("user", () => {
    let metadata: EntityMetadata;

    beforeAll(() => {
      metadata = dataSource.getMetadata(User);
    });

    it("keeps only the columns an institution account uses", () => {
      expect(metadata.columns.map((c) => c.databaseName).sort()).toEqual(
        [
          "createdAt",
          "email",
          "id",
          "institutionName",
          "institutionSlug",
          "isActive",
          "isApproved",
          "isEmailVerified",
          "lastLoginAt",
          "passwordHash",
          "role",
          "updatedAt",
        ].sort(),
      );
    });

    it("keeps an account released unless the back says otherwise", () => {
      expect(metadata.findColumnWithPropertyName("isApproved")?.default).toBe(
        true,
      );
    });

    it("defaults the role to institution", () => {
      expect(metadata.findColumnWithPropertyName("role")?.default).toBe(
        "institution",
      );
    });

    it("makes institutionSlug unique and nullable", () => {
      const unique = metadata.uniques.find(
        (u) => u.name === "UQ_user_institution_slug",
      );
      expect(unique?.columns.map((c) => c.databaseName)).toEqual([
        "institutionSlug",
      ]);
      expect(
        metadata.findColumnWithPropertyName("institutionSlug")?.isNullable,
      ).toBe(true);
    });
  });
});
