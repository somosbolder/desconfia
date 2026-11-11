import { ApiProperty } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { Equals, IsEmail, IsString, Length, Matches } from "class-validator";

/** Shape only — the value itself is checked against the server's constant. */
const TERMS_VERSION_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * The gameplate took `institutionSlug` and `nickname` from the client here.
 * DesconfIA takes only the display name: the slug is the tenancy key, so the
 * server derives it from the name and never accepts it as input (#271).
 */
export class PasswordRegisterDto {
  @ApiProperty({
    example: "institution@example.com",
    description: "Institution account email address",
  })
  // One account per address, whatever the case the user typed it in.
  @Transform(({ value }) =>
    typeof value === "string" ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  email!: string;

  @ApiProperty({
    example: "Correct-Horse-Battery-Staple9",
    description: "Password (minimum 12 characters)",
    minLength: 12,
  })
  @IsString()
  @Length(12, 128)
  password!: string;

  @ApiProperty({ example: "Escola Municipal Centro" })
  @IsString()
  @Length(2, 100)
  institutionName!: string;

  /**
   * Acceptance of the Terms of Use. `@Equals(true)` rather than
   * `@IsBoolean()`: registration without acceptance is not a valid request, so
   * it is refused at the DTO rather than reaching the service and being
   * silently recorded as a decline.
   */
  @ApiProperty({
    example: true,
    description: "Must be true — registration requires accepting the terms",
  })
  @Equals(true)
  termsAccepted!: boolean;

  /**
   * The terms version the client actually rendered. Checked against the
   * server's own constant in PasswordAuthService.register — see
   * isCurrentTermsVersion for why a mismatch is refused rather than re-stamped.
   */
  @ApiProperty({
    example: "2026-11-11",
    description: "ISO date of the terms version shown to the user",
  })
  @IsString()
  @Matches(TERMS_VERSION_PATTERN, {
    message: "termsVersion must be an ISO date (YYYY-MM-DD)",
  })
  termsVersion!: string;
}
