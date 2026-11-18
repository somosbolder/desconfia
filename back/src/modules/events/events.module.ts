import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { GameEvent } from "../analytics/game-event.entity";
import { InviteLink } from "../invite-links/invite-link.entity";
import { User } from "../users/user.entity";
import { EventsController } from "./events.controller";
import { EventsService } from "./events.service";

@Module({
  // User is listed because InviteLink has a relation to it, and
  // autoLoadEntities only knows the entities some module registers.
  imports: [TypeOrmModule.forFeature([GameEvent, InviteLink, User])],
  controllers: [EventsController],
  providers: [EventsService],
})
export class EventsModule {}
