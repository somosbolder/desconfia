import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Post,
  Query,
} from "@nestjs/common";
import { GuestPlay } from "../auth/decorators/guest-play.decorator";
import { SaveCollectiblesDto } from "./dto/save-collectibles.dto";
import { UserCollectibleQueryDto } from "./dto/user-collectible-query.dto";
import { UserCollectible } from "./user-collectible.entity";
import { UserCollectibleService } from "./user-collectible.service";

@Controller("scores")
export class ScoringController {
  constructor(
    private readonly userCollectibleService: UserCollectibleService,
  ) {}

  @GuestPlay()
  @Get(":userId/collectibles")
  async getUserCollectibles(
    @Param("userId") userId: string,
    @Query() query: UserCollectibleQueryDto,
  ): Promise<UserCollectible[]> {
    return this.userCollectibleService.findByUser(userId, query);
  }

  @GuestPlay()
  @Post(":userId/collectibles")
  async saveCollectibles(
    @Param("userId") userId: string,
    @Body() dto: SaveCollectiblesDto,
    @Headers("x-guest-id") guestId: string | undefined,
  ): Promise<{ success: true }> {
    if (guestId) {
      return { success: true };
    }
    await this.userCollectibleService.recordCollectibles(
      dto.collectibles.map((c) => ({
        userId,
        collectibleId: c.collectibleId,
        collectibleType: c.collectibleType,
        levelId: c.levelId,
      })),
    );
    return { success: true };
  }
}
