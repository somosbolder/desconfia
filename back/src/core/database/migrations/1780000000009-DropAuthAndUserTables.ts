import type { MigrationInterface, QueryRunner } from "typeorm";

/**
 * The game only has guest play. Drops every table that depended on a
 * logged-in user, plus the enums only those tables used.
 *
 * `down()` recreates the schema as left by InitialMigration1777927558352,
 * UpdateUserEntity1778520132998 and the later migrations that touched these
 * tables. Dropped rows are not recoverable.
 */
export class DropAuthAndUserTables1780000000009 implements MigrationInterface {
  name = "DropAuthAndUserTables1780000000009";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user_progress" DROP CONSTRAINT "FK_b5d0e1b57bc6c761fb49e79bf89"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_badge" DROP CONSTRAINT "FK_dc6bb11dce7a0a591b5cae0af25"`,
    );

    await queryRunner.query(`DROP TABLE "user_progress"`);
    await queryRunner.query(`DROP TABLE "user_badge"`);
    await queryRunner.query(`DROP TABLE "user_score"`);
    await queryRunner.query(`DROP TABLE "user_collectible"`);
    await queryRunner.query(`DROP TABLE "refresh_token"`);
    await queryRunner.query(`DROP TABLE "magic_link_token"`);
    await queryRunner.query(`DROP TABLE "user"`);
    await queryRunner.query(`DROP TABLE "user_interested"`);

    await queryRunner.query(`DROP TYPE "public"."magic_link_token_type_enum"`);
    await queryRunner.query(`DROP TYPE "public"."user_role_enum"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."user_role_enum" AS ENUM('player', 'institution', 'admin')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."magic_link_token_type_enum" AS ENUM('magic_link', 'verification')`,
    );

    await queryRunner.query(`
      CREATE TABLE "user_interested" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "email" character varying(255) NULL,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_user_interested" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_user_interested_email" ON "user_interested" ("email")`,
    );

    await queryRunner.query(
      `CREATE TABLE "user" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "email" character varying NOT NULL, "role" "public"."user_role_enum" NOT NULL DEFAULT 'player', "isActive" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "nickname" character varying NOT NULL, "firstName" character varying NOT NULL, "lastName" character varying NOT NULL, "dateOfBirth" date NOT NULL, "isEmailVerified" boolean NOT NULL DEFAULT false, "lastLoginAt" TIMESTAMP, CONSTRAINT "UQ_e12875dfb3b1d92d7d7c5377e22" UNIQUE ("email"), CONSTRAINT "UQ_e2364281027b926b879fa2fa1e0" UNIQUE ("nickname"), CONSTRAINT "PK_cace4a159ff9f2512dd42373760" PRIMARY KEY ("id"))`,
    );

    await queryRunner.query(
      `CREATE TABLE "magic_link_token" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "token" character varying NOT NULL, "type" "public"."magic_link_token_type_enum" NOT NULL, "expiresAt" TIMESTAMP NOT NULL, "usedAt" TIMESTAMP, "deviceNonce" character varying, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "userAgent" character varying, "ipAddress" character varying, "userId" uuid, CONSTRAINT "PK_dd1d00fdff85260e45d6e72f979" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "refresh_token" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "token" character varying NOT NULL, "expiresAt" TIMESTAMP NOT NULL, "revokedAt" TIMESTAMP, "replacedByToken" character varying, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "userAgent" character varying, "ipAddress" character varying, "userId" uuid, CONSTRAINT "PK_b575dd3c21fb0831013c909e7fe" PRIMARY KEY ("id"))`,
    );

    await queryRunner.query(`
      CREATE TABLE "user_collectible" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "userId" character varying NOT NULL,
        "collectibleId" character varying NOT NULL,
        "collectibleType" character varying NOT NULL,
        "levelId" character varying NOT NULL,
        "collectedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_user_collectible" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_user_collectible_unique" ON "user_collectible" ("userId", "collectibleId", "collectibleType")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_user_collectible_user" ON "user_collectible" ("userId")`,
    );

    await queryRunner.query(`
      CREATE TABLE "user_score" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "userId" character varying NOT NULL,
        "levelId" character varying NOT NULL,
        "totalQuarters" integer NOT NULL,
        "totalStars" double precision NOT NULL,
        "rating" character varying NOT NULL,
        "floorScores" jsonb,
        "quizScore" jsonb,
        "timestamp" TIMESTAMP NOT NULL DEFAULT now(),
        "intermediateQuizScore" jsonb,
        CONSTRAINT "PK_f1a2b3c4d5e6f7a8b9c0d1e2f3a" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(
      `CREATE TABLE "user_badge" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" uuid NOT NULL, "badgeId" uuid NOT NULL, "earnedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_be9b63df63d3d091441ae9b003c" UNIQUE ("userId", "badgeId"), CONSTRAINT "PK_c5db2542e028558c5306c9d7f42" PRIMARY KEY ("id"))`,
    );

    await queryRunner.query(
      `CREATE TABLE "user_progress" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" uuid NOT NULL, "currentLevel" integer NOT NULL DEFAULT '1', "totalStars" double precision NOT NULL DEFAULT '0', "completedLevels" jsonb NOT NULL DEFAULT '{}', "clues" jsonb NOT NULL DEFAULT '{}', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "quizResults" jsonb NOT NULL DEFAULT '{}', "intermediateQuizResults" jsonb NOT NULL DEFAULT '{}', CONSTRAINT "REL_b5d0e1b57bc6c761fb49e79bf8" UNIQUE ("userId"), CONSTRAINT "PK_7b5eb2436efb0051fdf05cbe839" PRIMARY KEY ("id"))`,
    );

    await queryRunner.query(
      `ALTER TABLE "magic_link_token" ADD CONSTRAINT "FK_addd46b404fa8329fecc16494de" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "refresh_token" ADD CONSTRAINT "FK_8e913e288156c133999341156ad" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_badge" ADD CONSTRAINT "FK_8a49533f303db990198b8c9ddf7" FOREIGN KEY ("badgeId") REFERENCES "badge"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_badge" ADD CONSTRAINT "FK_dc6bb11dce7a0a591b5cae0af25" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_progress" ADD CONSTRAINT "FK_b5d0e1b57bc6c761fb49e79bf89" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }
}
