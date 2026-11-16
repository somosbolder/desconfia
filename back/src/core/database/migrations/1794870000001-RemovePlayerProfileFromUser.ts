import type { MigrationInterface, QueryRunner } from "typeorm";

/**
 * The v1 has no player account. Every user row is an institution account, so
 * the player profile columns from the gameplate go away and the role default
 * becomes institution.
 *
 * down adds the columns back. Rows created while they were gone get
 * placeholder values (the row id as nickname, empty names and 1900-01-01 as
 * birth date), because the gameplate columns are NOT NULL and nickname is
 * unique.
 */
export class RemovePlayerProfileFromUser1794870000001
  implements MigrationInterface
{
  name = "RemovePlayerProfileFromUser1794870000001";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" DROP CONSTRAINT "UQ_e2364281027b926b879fa2fa1e0"`,
    );
    await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "nickname"`);
    await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "firstName"`);
    await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "lastName"`);
    await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "dateOfBirth"`);
    await queryRunner.query(
      `ALTER TABLE "user" ALTER COLUMN "role" SET DEFAULT 'institution'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" ALTER COLUMN "role" SET DEFAULT 'player'`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" ADD "nickname" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" ADD "firstName" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" ADD "lastName" character varying`,
    );
    await queryRunner.query(`ALTER TABLE "user" ADD "dateOfBirth" date`);
    await queryRunner.query(
      `UPDATE "user" SET "nickname" = "id"::text, "firstName" = '', "lastName" = '', "dateOfBirth" = '1900-01-01'`,
    );
    for (const column of ["nickname", "firstName", "lastName", "dateOfBirth"]) {
      await queryRunner.query(
        `ALTER TABLE "user" ALTER COLUMN "${column}" SET NOT NULL`,
      );
    }
    await queryRunner.query(
      `ALTER TABLE "user" ADD CONSTRAINT "UQ_e2364281027b926b879fa2fa1e0" UNIQUE ("nickname")`,
    );
  }
}
