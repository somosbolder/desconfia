import type { MigrationInterface, QueryRunner } from "typeorm";

export class RemoveSeededBadges1780000000008 implements MigrationInterface {
  name = "RemoveSeededBadges1780000000008";

  // Values copied from SeedBadges1777927558353 and AddBadgeStatFields1777927558354.
  private badges = [
    {
      id: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
      name: "Explorador",
      description: "Inspecionou todos os objetos.",
      iconUrl: "/badges/badge_explorer.png",
      type: "special",
      statRequired: "objects_inspected",
      condition: ">=",
      goalValue: 10,
    },
    {
      id: "b2c3d4e5-f6a7-8901-bcde-f12345678901",
      name: "Restaurador",
      description: "Resolveu sem erros.",
      iconUrl: "/badges/badge_restorer.png",
      type: "special",
      statRequired: "puzzles_solved_flawlessly",
      condition: ">=",
      goalValue: 1,
    },
    {
      id: "c3d4e5f6-a7b8-9012-cdef-123456789012",
      name: "Curador",
      description: "Acertou 100% do quiz.",
      iconUrl: "/badges/badge_curator.png",
      type: "special",
      statRequired: "quiz_perfect_score",
      condition: "==",
      goalValue: 1,
    },
    {
      id: "d4e5f6a7-b8c9-0123-defa-234567890123",
      name: "Detetive",
      description: "Coletou pista secreta.",
      iconUrl: "/badges/badge_detective.png",
      type: "special",
      statRequired: "secret_clues_collected",
      condition: ">=",
      goalValue: 1,
    },
    {
      id: "e5f6a7b8-c9d0-1234-efab-345678901234",
      name: "Persistente",
      description: "Concluiu o quiz após uma falha anterior.",
      iconUrl: "/badges/badge_persistent.png",
      type: "special",
      statRequired: "quiz_solved_after_failure",
      condition: "==",
      goalValue: 1,
    },
  ];

  public async up(queryRunner: QueryRunner): Promise<void> {
    // "user_badge"."badgeId" references "badge" with ON DELETE CASCADE,
    // so earned badges are removed together with the badge rows.
    await queryRunner.query(`DELETE FROM "badge" WHERE "name" = ANY($1)`, [
      this.badges.map((badge) => badge.name),
    ]);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Restores the badge catalog only. Deleted "user_badge" rows are not recoverable.
    for (const badge of this.badges) {
      await queryRunner.query(
        `INSERT INTO "badge" ("id", "name", "description", "iconUrl", "type", "statRequired", "condition", "goalValue", "createdAt") VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW()) ON CONFLICT ("id") DO NOTHING`,
        [
          badge.id,
          badge.name,
          badge.description,
          badge.iconUrl,
          badge.type,
          badge.statRequired,
          badge.condition,
          badge.goalValue,
        ],
      );
    }
  }
}
