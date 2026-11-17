import { FindOperator } from "typeorm";
import type { MagicLinkToken } from "../../../src/modules/auth/entities/magic-link-token.entity";
import type { User } from "../../../src/modules/users/user.entity";

/**
 * Just enough of a TypeORM repository for MagicLinkService: equality,
 * `user: { id }`, IsNull() and MoreThan() in the update criteria. The
 * conditional update is what makes a token single-use, so the fake has to
 * honour it rather than always report a hit.
 */
export function inMemoryTokenRepository(resolveUser: (id: string) => User) {
  const rows: MagicLinkToken[] = [];

  function matches(row: MagicLinkToken, criteria: Record<string, unknown>) {
    return Object.entries(criteria).every(([key, expected]) => {
      const actual = (row as unknown as Record<string, unknown>)[key];
      if (key === "user") {
        return row.user.id === (expected as { id: string }).id;
      }
      if (expected instanceof FindOperator) {
        if (expected.type === "isNull") return actual === null;
        if (expected.type === "moreThan") {
          return (actual as Date) > (expected.value as Date);
        }
        throw new Error(`Unsupported operator ${expected.type}`);
      }
      return actual === expected;
    });
  }

  return {
    rows,
    create: (data: Partial<MagicLinkToken>) =>
      ({ usedAt: null, ...data }) as MagicLinkToken,
    save: async (row: MagicLinkToken) => {
      rows.push({ ...row, id: `token-${rows.length + 1}` });
      return row;
    },
    // Loads the user, as `relations: ["user"]` does.
    findOne: async ({ where }: { where: Record<string, unknown> }) => {
      const row = rows.find((candidate) => matches(candidate, where));
      return row ? { ...row, user: resolveUser(row.user.id) } : null;
    },
    update: async (
      criteria: Record<string, unknown>,
      patch: Partial<MagicLinkToken>,
    ) => {
      const hits = rows.filter((row) => matches(row, criteria));
      for (const row of hits) Object.assign(row, patch);
      return { affected: hits.length };
    },
  };
}
