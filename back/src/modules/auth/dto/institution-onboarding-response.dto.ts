import { ApiProperty } from "@nestjs/swagger";

export class InstitutionOnboardingResponseDto {
  @ApiProperty({ example: "empresa-exemplo" })
  institutionSlug!: string;

  @ApiProperty({ example: "Empresa Exemplo" })
  institutionName!: string;
}
