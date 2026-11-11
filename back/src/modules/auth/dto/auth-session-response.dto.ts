import { ApiProperty } from "@nestjs/swagger";
import { Role } from "../../users/enums/role.enum";

export class InstitutionProfileDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  id!: string;

  @ApiProperty({ example: "contato@escola.exemplo" })
  email!: string;

  @ApiProperty({ enum: Role, example: Role.Institution })
  role!: Role;

  @ApiProperty({ example: "escola-municipal-centro", nullable: true })
  institutionSlug!: string | null;

  @ApiProperty({ example: "Escola Municipal Centro", nullable: true })
  institutionName!: string | null;

  @ApiProperty({
    example: true,
    description: "Holds a live acceptance of the current Terms of Use",
  })
  termsAccepted!: boolean;
}

export class AuthTokensDto {
  @ApiProperty({ description: "Bearer token for /api/v1 routes" })
  accessToken!: string;

  @ApiProperty({ example: "2026-11-11T20:00:00.000Z" })
  accessTokenExpiresAt!: string;

  @ApiProperty({
    description: "Single-use token for POST /auth/password/refresh",
  })
  refreshToken!: string;
}

export class AuthSessionResponseDto extends AuthTokensDto {
  @ApiProperty({ example: "/institution" })
  redirectTo!: string;

  @ApiProperty({ type: InstitutionProfileDto })
  user!: InstitutionProfileDto;
}
