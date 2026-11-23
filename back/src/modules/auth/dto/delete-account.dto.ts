import { ApiProperty } from "@nestjs/swagger";
import { IsString, MaxLength, MinLength } from "class-validator";

export class DeleteAccountDto {
  @ApiProperty({ example: "Correct-Horse-Battery-Staple9" })
  @IsString()
  @MinLength(1)
  @MaxLength(256)
  password!: string;
}
