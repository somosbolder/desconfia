import type { MigrationInterface, QueryRunner } from "typeorm";

export class RenameVillainCollectibleType1780000000007
  implements MigrationInterface
{
  name = "RenameVillainCollectibleType1780000000007";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "user_collectible" SET "collectibleType" = 'COLLECTIBLE' WHERE "collectibleType" = 'CLUE_VILLAIN'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "user_collectible" SET "collectibleType" = 'CLUE_VILLAIN' WHERE "collectibleType" = 'COLLECTIBLE'`,
    );
  }
}
