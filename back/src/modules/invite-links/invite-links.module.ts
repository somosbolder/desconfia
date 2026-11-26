import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { User } from "../users/user.entity";
import { InviteClaimController } from "./invite-claim.controller";
import { InviteLink } from "./invite-link.entity";
import { InviteLinksController } from "./invite-links.controller";
import { InviteLinksService } from "./invite-links.service";

@Module({
  // User is listed because InviteLink has a relation to it, as in
  // EventsModule.
  imports: [TypeOrmModule.forFeature([InviteLink, User])],
  controllers: [InviteLinksController, InviteClaimController],
  providers: [InviteLinksService],
})
export class InviteLinksModule {}
