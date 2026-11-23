import { ApiProperty } from "@nestjs/swagger";
import { IsString, Length, MinLength } from "class-validator";

export class PasswordResetConfirmDto {
  @ApiProperty({ description: "Raw password reset token from the e-mail link" })
  @IsString()
  @MinLength(1)
  token!: string;

  /** Same bounds as PasswordRegisterDto. */
  @ApiProperty({ example: "New-Correct-Horse-Battery9", minLength: 12 })
  @IsString()
  @Length(12, 128)
  newPassword!: string;
}
