import { InstitutionSlugService } from "../../../src/modules/auth/services/institution-slug.service";
import { MAX_SLUG_LENGTH } from "../../../src/modules/events/invite-cookie";
import { MAX_GROUP_NAME_LENGTH } from "../../../src/modules/invite-links/invite-link-body.schema";
import type { User } from "../../../src/modules/users/user.entity";
import type { UserService } from "../../../src/modules/users/user.service";

/** The longest name `InstitutionOnboardingDto` and registration accept. */
const LONGEST_NAME = "A".repeat(100);

function serviceWith(taken: Set<string>) {
  const userService = {
    findByInstitutionSlug: jest.fn(async (slug: string) =>
      taken.has(slug) ? ({ institutionSlug: slug } as User) : null,
    ),
  } as unknown as UserService;
  return new InstitutionSlugService(userService);
}

describe("InstitutionSlugService", () => {
  it("keeps every character of the longest name, past the 64 of a group", async () => {
    const slug = await serviceWith(new Set()).uniqueSlugFor(LONGEST_NAME);

    expect(slug).toBe("a".repeat(100));
    expect(slug.length).toBeGreaterThan(MAX_GROUP_NAME_LENGTH);
  });

  it("stays within the gp_invite limit after a collision", async () => {
    const slug = await serviceWith(new Set(["a".repeat(100)])).uniqueSlugFor(
      LONGEST_NAME,
    );

    expect(slug).toMatch(/^a{100}-[0-9a-f]{4}$/);
    expect(slug.length).toBeLessThanOrEqual(MAX_SLUG_LENGTH);
  });
});
