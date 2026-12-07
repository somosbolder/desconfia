import type { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Ties each invite link to the institution account that owns it.
 *
 * user.institutionSlug becomes unique, so each institution has one account
 * and invite_link.institutionSlug can reference it. Postgres allows many
 * nulls under a unique constraint, so accounts that have not finished
 * onboarding can coexist. Deleting an account deletes its links. Changing a
 * slug that has links is blocked, so links and past events never disagree on
 * the slug.
 *
 * The single-column index on invite_link.institutionSlug goes away: the
 * unique pair (institutionSlug, groupSlug) starts with the same column and
 * already serves those lookups.
 */
export class LinkInviteLinkToInstitution1794870000002
  implements MigrationInterface
{
  name = "LinkInviteLinkToInstitution1794870000002";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" ADD CONSTRAINT "UQ_user_institution_slug" UNIQUE ("institutionSlug")`,
    );
    await queryRunner.query(
      `ALTER TABLE "invite_link" ADD CONSTRAINT "FK_invite_link_institution_slug" FOREIGN KEY ("institutionSlug") REFERENCES "user"("institutionSlug") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_invite_link_institution_slug"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE INDEX "IDX_invite_link_institution_slug" ON "invite_link" ("institutionSlug")`,
    );
    await queryRunner.query(
      `ALTER TABLE "invite_link" DROP CONSTRAINT "FK_invite_link_institution_slug"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" DROP CONSTRAINT "UQ_user_institution_slug"`,
    );
  }
}
