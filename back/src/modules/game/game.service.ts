import { Injectable } from "@nestjs/common";
import { EventEmitter2 } from "@nestjs/event-emitter";
import { PinoLogger } from "nestjs-pino";
import type { GameEventPayload } from "../../shared/events/game-events";

@Injectable()
export class GameService {
  constructor(
    private readonly logger: PinoLogger,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async processEvent(
    payload: GameEventPayload,
    userId?: string,
  ): Promise<void> {
    const finalUserId = userId ?? payload.userId;
    this.logger.info(
      { eventType: payload.type, userId: finalUserId },
      "Processing game event",
    );
    const event: GameEventPayload = {
      ...payload,
      userId: finalUserId,
      timestamp: payload.timestamp ?? new Date(),
    };

    this.eventEmitter.emit(event.type, event);

    this.eventEmitter.emit("game.event", event);
  }
}
