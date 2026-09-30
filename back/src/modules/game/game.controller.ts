import { Body, Controller, Headers, Post } from "@nestjs/common";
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
    await this.gameService.processEvent(payload, guestId);
    return { success: true };
  }
}
