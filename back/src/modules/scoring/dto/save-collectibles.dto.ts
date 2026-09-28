import { Type } from "class-transformer";
import { IsArray, IsIn, IsString, ValidateNested } from "class-validator";

class CollectibleRecordDto {
  @IsString()
  collectibleId!: string;

  @IsString()
  @IsIn(["COLLECTIBLE"])
  collectibleType!: "COLLECTIBLE";

  @IsString()
  levelId!: string;
}

export class SaveCollectiblesDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CollectibleRecordDto)
  collectibles!: CollectibleRecordDto[];
}
