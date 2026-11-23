import { ApiProperty } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { IsEmail } from "class-validator";

export class EmailVerificationRequestDto {
  @ApiProperty({ example: "contato@empresa.exemplo" })
  // Same normalization as login and registration.
  @Transform(({ value }) =>
    typeof value === "string" ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  email!: string;
}
