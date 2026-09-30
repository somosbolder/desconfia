import { IsInt, IsObject, IsOptional, Min } from "class-validator";

export class UpdateProgressionDto {
  @IsInt()
  @Min(1)
  @IsOptional()
  currentLevel?: number;

  @IsObject()
  @IsOptional()
  completedLevels?: Record<string, unknown>;

  @IsObject()
  @IsOptional()
  clues?: Record<string, unknown>;
}
