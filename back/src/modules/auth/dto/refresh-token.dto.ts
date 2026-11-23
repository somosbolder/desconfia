import { ApiProperty } from "@nestjs/swagger";
import { IsString, MinLength } from "class-validator";

/**
 * The gameplate read the refresh token from an httpOnly cookie. In DesconfIA
 * the caller is the front's NextAuth server code, not a browser, so the token
 * travels in the body instead. Only logout takes it.
 */
export class RefreshTokenDto {
  @ApiProperty({ description: "Raw refresh token returned by login" })
  @IsString()
  @MinLength(1)
  refreshToken!: string;
}
