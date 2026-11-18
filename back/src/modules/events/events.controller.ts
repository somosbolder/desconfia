import {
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
   * client's retry queue can drop it.
   */
  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  @UseGuards(EventsThrottlerGuard)
  async receive(
    @Body(new ZodBodyPipe(gameEventBodySchema)) body: GameEventBody,
    @Req() request: Request,
  ): Promise<{ accepted: true }> {
    await this.events.ingest(body, readPlayerCookies(request));
    return { accepted: true };
  }
}
