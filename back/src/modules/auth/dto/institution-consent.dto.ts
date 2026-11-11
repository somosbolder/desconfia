import { ApiProperty } from "@nestjs/swagger";
import { Equals, IsString, Matches } from "class-validator";

/** Shape only — the value itself is checked against the server's constant. */
const TERMS_VERSION_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Body for POST /auth/institution/terms, the re-consent action for an account
 * whose acceptance a material revision retired. Same trust boundary as
 * onboarding: the account comes from the access token, never from the body.
 */
export class InstitutionConsentDto {
  @ApiProperty({ example: true })
  @Equals(true)
  termsAccepted!: boolean;

  @ApiProperty({ example: "2026-11-11" })
  @IsString()
  @Matches(TERMS_VERSION_PATTERN, {
    message: "termsVersion must be an ISO date (YYYY-MM-DD)",
  })
  termsVersion!: string;
}
