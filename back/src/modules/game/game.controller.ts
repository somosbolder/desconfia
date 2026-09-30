import { Body, Controller, Headers, Post } from "@nestjs/common";
import { randomUUID } from "crypto";
import type { GameEventPayload } from "../../shared/events/game-events";
import { GameService } from "./game.service";

@Controller("events")
export class GameController {
  constructor(private readonly gameService: GameService) {}

  @Post()
  async receiveEvent(
    @Body() payload: GameEventPayload,
    @Headers("x-guest-id") guestId: string | undefined,
  ): Promise<{ success: boolean }> {
    const playerId = guestId ?? randomUUID();
    await this.gameService.processEvent(payload, playerId);
    return { success: true };
  }
}
