import { ApiProperty } from "@nestjs/swagger";
import { IsString, MinLength } from "class-validator";

export class EmailVerificationConfirmDto {
  @ApiProperty({ description: "Raw verification token from the e-mail link" })
  @IsString()
  @MinLength(1)
  token!: string;
}
