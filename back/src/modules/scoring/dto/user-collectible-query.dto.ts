import { IsIn, IsOptional, IsString } from "class-validator";

export class UserCollectibleQueryDto {
  @IsOptional()
  @IsString()
  levelId?: string;

  @IsOptional()
  @IsString()
  @IsIn(["COLLECTIBLE"])
  collectibleType?: "COLLECTIBLE";
}
