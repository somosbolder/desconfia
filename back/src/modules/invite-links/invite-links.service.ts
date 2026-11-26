import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { QueryFailedError, type Repository } from "typeorm";
import { toSlug } from "../auth/utils/slugify";
import type { InvitePair } from "../events/invite-cookie";
import { InviteLink } from "./invite-link.entity";
import { MAX_GROUP_NAME_LENGTH } from "./invite-link-body.schema";

/** Postgres error code of a unique violation. */
const UNIQUE_VIOLATION = "23505";

/** The group slug of a name: `toSlug`, cut to the longest name. */
export function groupSlugFor(groupName: string): string {
  return toSlug(groupName).slice(0, MAX_GROUP_NAME_LENGTH).replace(/-+$/, "");
}

/**
 * Invite links of an institution. Adapted from the Guardião
 * `campaign-links` module at a5ae1dbf. The changes: the institution comes
 * from the access token, the back derives the group slug from a free name,
 * and a link of another institution answers 404, as a missing one does.
 */
@Injectable()
export class InviteLinksService {
  constructor(
    @InjectRepository(InviteLink)
    private readonly links: Repository<InviteLink>,
  ) {}

  list(institutionSlug: string): Promise<InviteLink[]> {
    return this.links.find({
      where: { institutionSlug },
      order: { createdAt: "DESC" },
    });
  }

  async create(
    institutionSlug: string,
    groupName: string,
  ): Promise<InviteLink> {
    const groupSlug = groupSlugFor(groupName);
    if (!groupSlug) {
      throw new BadRequestException({
        statusCode: 400,
        code: "invalid_group_name",
        message: "The group name needs a letter or a digit",
      });
    }
    if (await this.links.existsBy({ institutionSlug, groupSlug })) {
      throw this.groupExists();
    }
    try {
      return await this.links.save(
        this.links.create({ institutionSlug, groupSlug, groupName }),
      );
    } catch (error) {
      // Two requests with the same name at once: the unique pair decides.
      if (
        error instanceof QueryFailedError &&
        (error.driverError as { code?: string })?.code === UNIQUE_VIOLATION
      ) {
        throw this.groupExists();
      }
      throw error;
    }
  }

  /**
   * Deletes only a link of `institutionSlug`. Events already attributed to
   * the link keep their slugs, and a new session is no longer attributed.
   */
  async delete(id: string, institutionSlug: string): Promise<void> {
    const { affected } = await this.links.delete({ id, institutionSlug });
    if (!affected) {
      throw new NotFoundException("Invite link not found");
    }
  }

  /** True when an institution created this pair and has not deleted it. */
  exists(pair: InvitePair): Promise<boolean> {
    return this.links.existsBy({
      institutionSlug: pair.institutionSlug,
      groupSlug: pair.groupSlug,
    });
  }

  private groupExists(): ConflictException {
    return new ConflictException({
      statusCode: 409,
      code: "group_exists",
      message: "This institution already has a link for this group",
    });
  }
}
