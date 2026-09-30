import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ScoringController } from "./scoring.controller";
import { UserCollectible } from "./user-collectible.entity";
import { UserCollectibleService } from "./user-collectible.service";

@Module({
  imports: [TypeOrmModule.forFeature([UserCollectible])],
  controllers: [ScoringController],
  providers: [UserCollectibleService],
})
export class ScoringModule {}
