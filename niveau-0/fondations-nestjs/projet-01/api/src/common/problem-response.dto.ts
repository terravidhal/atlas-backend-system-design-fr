import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ProblemErrorDto {
  @ApiProperty()
  detail!: string;

  @ApiProperty({ description: 'Pointeur JSON vers le champ fautif.' })
  pointer!: string;
}

export class ProblemResponseDto {
  @ApiProperty({ format: 'uri-reference', example: 'about:blank' })
  type!: string;

  @ApiProperty({ example: 'Requête invalide' })
  title!: string;

  @ApiProperty({ example: 400 })
  status!: number;

  @ApiPropertyOptional()
  detail?: string;

  @ApiPropertyOptional({ format: 'uri-reference' })
  instance?: string;

  @ApiPropertyOptional({ example: 'URL_INVALIDE' })
  code?: string;

  @ApiPropertyOptional({ type: () => [ProblemErrorDto] })
  errors?: ProblemErrorDto[];
}
