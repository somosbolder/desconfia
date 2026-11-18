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
@Public()
@Controller("events")
export class EventsController {
  constructor(private readonly events: EventsService) {}

  /**
   * One event per request. A resent `eventId` also answers 202, so the
   * client's retry queue can drop it. Without a valid `gp_distinct_id`
   * cookie the event answers 400: an event without a player would count as
   * a session but never as a player.
   */
  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  @UseGuards(EventsThrottlerGuard)
  async receive(
    @Body(new ZodBodyPipe(gameEventBodySchema)) body: GameEventBody,
    @Req() request: Request,
  ): Promise<{ accepted: true }> {
    const { userId, invite } = readPlayerCookies(request);
    if (!userId) {
      throw new BadRequestException({
        statusCode: 400,
        code: "missing_player",
        message: "Missing or invalid gp_distinct_id cookie",
      });
    }
    await this.events.ingest(body, { userId, invite });
    return { accepted: true };
  }
}
