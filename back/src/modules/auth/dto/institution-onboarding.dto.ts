import { ApiProperty } from "@nestjs/swagger";
import {
  Equals,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from "class-validator";

/** Shape only — the value itself is checked against the server's constant. */
const TERMS_VERSION_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Body for POST /auth/institution/onboarding. The gameplate version also
 * carried a `userId`, because its caller authenticated with a shared upsert
 * token. Here the caller sends the institution's own access token, so the
 * account always comes from that token and the body has no `userId` (#271).
 */
export class InstitutionOnboardingDto {
  @ApiProperty({ example: "Escola Municipal Centro" })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  institutionName!: string;

  @ApiProperty({ example: true })
  @Equals(true)
  termsAccepted!: boolean;

  /** The terms version the client rendered — checked against the constant. */
  @ApiProperty({ example: "2026-11-11" })
  @IsString()
  @Matches(TERMS_VERSION_PATTERN, {
    message: "termsVersion must be an ISO date (YYYY-MM-DD)",
  })
  termsVersion!: string;
}
