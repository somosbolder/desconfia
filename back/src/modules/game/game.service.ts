import { randomUUID } from "node:crypto";
import { Injectable } from "@nestjs/common";
import { EventEmitter2 } from "@nestjs/event-emitter";
import { PinoLogger } from "nestjs-pino";
import type { GameEventPayload } from "../../shared/events/game-events";

function nonEmpty(value: string | undefined): string | undefined {
  return value?.trim() ? value : undefined;
}

@Injectable()
export class GameService {
  constructor(
    private readonly logger: PinoLogger,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  /**
   * Player id precedence: `x-guest-id` header, then `payload.userId`, then a
   * random UUID. `navigator.sendBeacon` cannot set headers, so `session.end`
   * arrives without `x-guest-id` and must keep the guest id from the payload.
   */
  resolvePlayerId(payload: GameEventPayload, guestId?: string): string {
    return nonEmpty(guestId) ?? nonEmpty(payload.userId) ?? randomUUID();
  }

  async processEvent(
    payload: GameEventPayload,
    guestId?: string,
  ): Promise<void> {
    const playerId = this.resolvePlayerId(payload, guestId);
    this.logger.info(
      { eventType: payload.type, userId: playerId },
      "Processing game event",
    );
    const event: GameEventPayload = {
      ...payload,
      userId: playerId,
      timestamp: payload.timestamp ?? new Date(),
    };

    this.eventEmitter.emit(event.type, event);

    this.eventEmitter.emit("game.event", event);
  }
}
