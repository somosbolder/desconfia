import type { MigrationInterface, QueryRunner } from "typeorm";

// Values of game_event_type_enum after the gameplate migrations. down
// recreates the enum with them.
const GAMEPLATE_EVENT_TYPES = [
  "game.started",
  "game.paused",
  "game.resumed",
  "session.end",
  "level.started",
  "level.completed",
  "level.failed",
  "level.restarted",
  "star.collected",
  "clue.used",
  "clue.unlocked",
  "progression.updated",
  "badge.earned",
  "badge.viewed",
  "event.logged",
  "quiz.completed",
  "quiz.failed",
  "intermediate-quiz.completed",
  "intermediate-quiz.failed",
];

/**
 * Adapts game_event to the v1 dashboard, following "Mudanças em game_event"
 * in docs/tecnico/esquema-dashboard-institucional.md.
 *
 * - eventId: client-generated uuid, unique, so a resent event is stored once
 * - userId: becomes NOT NULL. It is the anonymous player id from the
 *   gp_distinct_id cookie, and an event without a player cannot be counted
 * - sessionId: the game session, counted by the dashboard
 * - schemaVersion and contentVersion: version of the event contract and of
 *   the game content the player saw
 * - institutionSlug and groupSlug: attribution resolved by the back from the
 *   invite link. Both null for an event without a link, both set otherwise
 * - type: varchar instead of a Postgres enum, so a new event needs no
 *   migration
 * - index on (institutionSlug, timestamp), because every dashboard query
 *   filters by institution and period
 *
 * The new NOT NULL columns have no default. game_event is empty when this
 * runs, because the DesconfIA back starts from an empty database.
 *
 * down drops the new columns and fails if a row has a type outside the
 * gameplate enum, instead of rewriting or deleting that row.
 */
export class AdaptGameEventForDashboard1794870000003
  implements MigrationInterface
{
  name = "AdaptGameEventForDashboard1794870000003";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "game_event" ALTER COLUMN "userId" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "game_event" ADD "eventId" uuid NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "game_event" ADD CONSTRAINT "UQ_game_event_event_id" UNIQUE ("eventId")`,
    );
    await queryRunner.query(
      `ALTER TABLE "game_event" ADD "sessionId" character varying NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "game_event" ADD "schemaVersion" integer NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "game_event" ADD "contentVersion" character varying NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "game_event" ADD "institutionSlug" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "game_event" ADD "groupSlug" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "game_event" ADD CONSTRAINT "CHK_game_event_attribution" CHECK (("institutionSlug" IS NULL) = ("groupSlug" IS NULL))`,
    );
    await queryRunner.query(
      `ALTER TABLE "game_event" ALTER COLUMN "type" TYPE character varying USING "type"::text`,
    );
    await queryRunner.query(`DROP TYPE "public"."game_event_type_enum"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_game_event_institution_slug_timestamp" ON "game_event" ("institutionSlug", "timestamp")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "public"."IDX_game_event_institution_slug_timestamp"`,
    );
    const values = GAMEPLATE_EVENT_TYPES.map((v) => `'${v}'`).join(", ");
    await queryRunner.query(
      `CREATE TYPE "public"."game_event_type_enum" AS ENUM(${values})`,
    );
    await queryRunner.query(
      `ALTER TABLE "game_event" ALTER COLUMN "type" TYPE "public"."game_event_type_enum" USING "type"::"public"."game_event_type_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "game_event" DROP CONSTRAINT "CHK_game_event_attribution"`,
    );
    await queryRunner.query(`ALTER TABLE "game_event" DROP COLUMN "groupSlug"`);
    await queryRunner.query(
      `ALTER TABLE "game_event" DROP COLUMN "institutionSlug"`,
    );
    await queryRunner.query(
      `ALTER TABLE "game_event" DROP COLUMN "contentVersion"`,
    );
    await queryRunner.query(
      `ALTER TABLE "game_event" DROP COLUMN "schemaVersion"`,
    );
    await queryRunner.query(`ALTER TABLE "game_event" DROP COLUMN "sessionId"`);
    await queryRunner.query(
      `ALTER TABLE "game_event" DROP CONSTRAINT "UQ_game_event_event_id"`,
    );
    await queryRunner.query(`ALTER TABLE "game_event" DROP COLUMN "eventId"`);
    await queryRunner.query(
      `ALTER TABLE "game_event" ALTER COLUMN "userId" DROP NOT NULL`,
    );
  }
}
