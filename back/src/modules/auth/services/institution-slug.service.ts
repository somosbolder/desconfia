import { randomUUID } from "node:crypto";
import { ConflictException, Injectable } from "@nestjs/common";
import { UserService } from "../../users/user.service";
import { slugify } from "../utils/slugify";

const MAX_ATTEMPTS = 10;

/**
 * Derives a free `institutionSlug` from a display name. Moved out of the
 * gameplate's OAuthUpsertController so registration and onboarding share it.
 * The slug is the tenancy key, so it is always built here and never taken
 * from the client.
 */
@Injectable()
export class InstitutionSlugService {
  constructor(private readonly userService: UserService) {}

  async uniqueSlugFor(institutionName: string): Promise<string> {
    const base = slugify(institutionName);
    let candidate = base;
    let attempt = 0;
    while (await this.userService.findByInstitutionSlug(candidate)) {
      attempt += 1;
      if (attempt > MAX_ATTEMPTS) {
        throw new ConflictException(
          "Could not generate a unique institution slug",
        );
      }
      candidate = `${base}-${randomUUID().slice(0, 4)}`;
    }
    return candidate;
  }
}
