import { ApiProperty } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { IsEmail } from "class-validator";

export class PasswordResetRequestDto {
  @ApiProperty({ example: "contato@empresa.exemplo" })
  // Same normalization as login and registration, so the lookup finds the
  // account whatever the case the user typed.
  @Transform(({ value }) =>
    typeof value === "string" ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  email!: string;
}
