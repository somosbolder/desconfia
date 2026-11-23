import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import type { Repository } from "typeorm";
import { GameEvent } from "../analytics/game-event.entity";
import { InviteLink } from "../invite-links/invite-link.entity";
import type { GameEventBody } from "./game-event-body.schema";
import type { PlayerCookies } from "./player-cookies";

export type Attribution = {
  institutionSlug: string | null;
  groupSlug: string | null;
};

const NO_ATTRIBUTION: Attribution = { institutionSlug: null, groupSlug: null };

/**
 * Stores a game event once per `eventId`.
 *
 * Adapted from the Guardião `back/src/modules/game` at 257d1b73. The changes:
 * a resent `eventId` is ignored, the player id never falls back to a random
 * uuid, and the institution and group come from the first-touch cookies,
 * checked against `invite_link`.
 */
@Injectable()
export class EventsService {
  constructor(
    @InjectRepository(GameEvent)
    private readonly gameEvents: Repository<GameEvent>,
    @InjectRepository(InviteLink)
    private readonly inviteLinks: Repository<InviteLink>,
  ) {}

  /**
   * Returns false when the `eventId` was already stored. The controller has
   * already refused an event without a player.
   */
  async ingest(
    body: GameEventBody,
    cookies: Pick<PlayerCookies, "invite"> & { userId: string },
  ): Promise<boolean> {
    const attribution = await this.resolveAttribution(cookies.invite);
    const inserted: unknown[] = await this.gameEvents.query(
      `INSERT INTO "game_event"
        ("eventId", "userId", "sessionId", "type", "schemaVersion",
         "contentVersion", "institutionSlug", "groupSlug", "metadata",
         "timestamp")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       ON CONFLICT ("eventId") DO NOTHING
       RETURNING "id"`,
      [
        body.eventId,
        cookies.userId,
        body.sessionId,
        body.type,
        body.schemaVersion,
        body.contentVersion,
        attribution.institutionSlug,
        attribution.groupSlug,
        JSON.stringify(body.metadata),
        body.timestamp,
      ],
    );
    return inserted.length > 0;
  }

  /**
   * The pair counts only if an institution created that link. A deleted
   * link, a typo or a forged cookie leaves the event unattributed.
   */
  async resolveAttribution(
    invite: PlayerCookies["invite"],
  ): Promise<Attribution> {
    if (!invite) return NO_ATTRIBUTION;
    const exists = await this.inviteLinks.existsBy({
      institutionSlug: invite.institutionSlug,
      groupSlug: invite.groupSlug,
    });
    return exists ? { ...invite } : NO_ATTRIBUTION;
  }
}
