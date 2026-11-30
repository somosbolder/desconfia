import type { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Whether the Bolder released the account to the dashboard (#382). With
 * REGISTRATION_REQUIRES_APPROVAL on, a new account starts as false. The
 * default true keeps every account created before this migration released.
 */
export class AddIsApprovedToUser1794870000005 implements MigrationInterface {
  name = "AddIsApprovedToUser1794870000005";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" ADD "isApproved" boolean NOT NULL DEFAULT true`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "isApproved"`);
  }
}
