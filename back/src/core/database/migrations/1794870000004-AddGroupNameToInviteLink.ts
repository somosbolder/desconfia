import type { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Stores the group name the institution typed, such as "Equipe de vendas".
 * The back derives `groupSlug` from it, and the dashboard shows the name.
 * A link created before this migration takes its slug as the name.
 */
export class AddGroupNameToInviteLink1794870000004
  implements MigrationInterface
{
  name = "AddGroupNameToInviteLink1794870000004";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "invite_link" ADD "groupName" character varying`,
    );
    await queryRunner.query(
      `UPDATE "invite_link" SET "groupName" = "groupSlug"`,
    );
    await queryRunner.query(
      `ALTER TABLE "invite_link" ALTER COLUMN "groupName" SET NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "invite_link" DROP COLUMN "groupName"`,
    );
  }
}
