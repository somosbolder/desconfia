import { ApiProperty } from "@nestjs/swagger";
import { IsString, MinLength } from "class-validator";

export class GoogleLoginDto {
  @ApiProperty({
    description:
      "ID token Google gave the front's NextAuth after the user signed in",
  })
  @IsString()
  @MinLength(1)
  idToken!: string;
}
