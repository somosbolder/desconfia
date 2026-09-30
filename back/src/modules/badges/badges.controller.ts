import { Controller, Get } from "@nestjs/common";
import { Badge } from "./badge.entity";
import { BadgesService } from "./badges.service";

@Controller("badges")
export class BadgesController {
  constructor(private readonly badgesService: BadgesService) {}

  @Get()
  async findAll(): Promise<Badge[]> {
    return this.badgesService.findAll();
  }
}
