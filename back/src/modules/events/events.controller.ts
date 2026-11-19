import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import type { Request } from "express";
import { ConfigService } from "../../core/config/config.service";
import { Public } from "../auth/decorators/public.decorator";
import { EventsService } from "./events.service";
import { EventsThrottlerGuard } from "./events-throttler.guard";
import {
  type GameEventBody,
  gameEventBodySchema,
} from "./game-event-body.schema";
import { readPlayerCookies } from "./player-cookies";
import { ZodBodyPipe } from "./zod-body.pipe";

/**
 * Game events from anonymous players. Public: the player has no account,
 * so the route skips the global JWT guard.
 * The contract is in `docs/tecnico/esquema-dashboard-institucional.md`.
 */
/** How far ahead of the server clock a client timestamp may be. */
export const MAX_CLOCK_AHEAD_MS = 5 * 60 * 1000;
/** Oldest event the client queue still resends: 7 days, as in the front. */
export const MAX_EVENT_AGE_MS = 7 * 24 * 60 * 60 * 1000;

@Public()
@Controller("events")
export class EventsController {
  constructor(
    private readonly events: EventsService,
    private readonly config: ConfigService,
  ) {}

  /**
   * One event per request. A resent `eventId` also answers 202, so the
   * client's retry queue can drop it.
   *
   * - Without the measurement consent of the cookie banner, the event
   *   answers 202 `{ accepted: false }` and is not stored. The front already
   *   holds such events back, so this only catches an old tab or a script.
   * - Without a valid `gp_distinct_id` cookie the event answers 400: an
   *   event without a player would count as a session but never as a player.
   * - A `timestamp` more than 5 minutes ahead of the server or older than
   *   the 7 days the client queue keeps an event answers 400. The dashboard
   *   reads the period from the server's `createdAt`, and this keeps the
   *   client clock from skewing durations and the order of attempts.
   */
  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  @UseGuards(EventsThrottlerGuard)
  async receive(
    @Body(new ZodBodyPipe(gameEventBodySchema)) body: GameEventBody,
    @Req() request: Request,
  ): Promise<{ accepted: boolean }> {
    const { userId, invite, measurementConsent } = readPlayerCookies(
      request,
      this.config.inviteCookieSecret,
    );
    if (!measurementConsent) return { accepted: false };
    if (!userId) {
      throw new BadRequestException({
        statusCode: 400,
        code: "missing_player",
        message: "Missing or invalid gp_distinct_id cookie",
      });
    }
    const sentAt = Date.parse(body.timestamp);
    const now = Date.now();
    if (sentAt > now + MAX_CLOCK_AHEAD_MS || sentAt < now - MAX_EVENT_AGE_MS) {
      throw new BadRequestException({
        statusCode: 400,
        code: "timestamp_out_of_range",
        message: "timestamp is too far from the server clock",
      });
    }
    await this.events.ingest(body, { userId, invite });
    return { accepted: true };
  }
}
