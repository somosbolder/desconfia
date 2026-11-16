import type { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Renames the gameplate campaign_link table to invite_link, and its source
 * column to groupSlug. The product calls it an invite link, and each link
 * belongs to a group. The column is groupSlug, not group, because group is a
 * reserved word in Postgres.
 *
 * The primary key, the unique pair and the index are renamed too, so no
 * constraint keeps the old name. Rows are kept as they are.
 *
 * See "Link de convite e grupo" in docs/tecnico/esquema-dashboard-institucional.md.
 */
export class RenameCampaignLinkToInviteLink1794870000000
  implements MigrationInterface
{
  name = "RenameCampaignLinkToInviteLink1794870000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "campaign_link" RENAME TO "invite_link"`,
    );
    await queryRunner.query(
      `ALTER TABLE "invite_link" RENAME COLUMN "source" TO "groupSlug"`,
    );
    await queryRunner.query(
      `ALTER TABLE "invite_link" RENAME CONSTRAINT "PK_campaign_link_id" TO "PK_invite_link_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "invite_link" RENAME CONSTRAINT "UQ_campaign_link_slug_source" TO "UQ_invite_link_institution_slug_group_slug"`,
    );
    await queryRunner.query(
      `ALTER INDEX "public"."IDX_campaign_link_institution_slug" RENAME TO "IDX_invite_link_institution_slug"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER INDEX "public"."IDX_invite_link_institution_slug" RENAME TO "IDX_campaign_link_institution_slug"`,
    );
    await queryRunner.query(
      `ALTER TABLE "invite_link" RENAME CONSTRAINT "UQ_invite_link_institution_slug_group_slug" TO "UQ_campaign_link_slug_source"`,
    );
    await queryRunner.query(
      `ALTER TABLE "invite_link" RENAME CONSTRAINT "PK_invite_link_id" TO "PK_campaign_link_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "invite_link" RENAME COLUMN "groupSlug" TO "source"`,
    );
    await queryRunner.query(
      `ALTER TABLE "invite_link" RENAME TO "campaign_link"`,
    );
  }
}
