import { ApiProperty } from '@nestjs/swagger';
import type { StatutLien } from '../domain/lien.js';

export class LienResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ pattern: '^[0-9a-z]{4,12}$', example: 'systeme1' })
  code!: string;

  @ApiProperty({ format: 'uri', example: 'https://example.com/' })
  url_originale!: string;

  @ApiProperty({ format: 'uri', example: 'https://sho.rt/systeme1' })
  url_courte!: string;

  @ApiProperty({ enum: ['ACTIF', 'EXPIRE', 'SUPPRIME'] })
  statut!: StatutLien;

  @ApiProperty({ format: 'date-time' })
  cree_le!: string;

  @ApiProperty({ format: 'date-time', nullable: true, type: String })
  expire_le!: string | null;

  @ApiProperty({ format: 'date-time', nullable: true, type: String })
  supprime_le!: string | null;

  @ApiProperty({ type: Number, format: 'int64', minimum: 0 })
  total_clics!: number;

  @ApiProperty({ format: 'date-time', nullable: true, type: String })
  premier_clic_le!: string | null;

  @ApiProperty({ format: 'date-time', nullable: true, type: String })
  dernier_clic_le!: string | null;
}

export class LienPageResponseDto {
  @ApiProperty({ type: () => [LienResponseDto] })
  items!: LienResponseDto[];

  @ApiProperty({ minimum: 1 })
  page!: number;

  @ApiProperty({ minimum: 1, maximum: 100 })
  limit!: number;

  @ApiProperty({ type: Number, format: 'int64', minimum: 0 })
  total!: number;
}
