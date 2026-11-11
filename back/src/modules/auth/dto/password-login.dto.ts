import { ApiProperty } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { IsEmail, IsString, MinLength } from "class-validator";

export class PasswordLoginDto {
  @ApiProperty({ example: "institution@example.com" })
  // One account per address, whatever the case the user typed it in.
  @Transform(({ value }) =>
    typeof value === "string" ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  email!: string;

  @ApiProperty({ example: "Correct-Horse-Battery-Staple9" })
  @IsString()
  @MinLength(1)
  password!: string;
}
