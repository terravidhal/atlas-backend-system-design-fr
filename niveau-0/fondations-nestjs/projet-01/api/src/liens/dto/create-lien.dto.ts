import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class CreateLienDto {
  @ApiProperty({
    description: 'URL absolue en http ou https, sans identifiants.',
    example: 'https://example.com/articles/system-design-backend',
    format: 'uri',
    minLength: 1,
    maxLength: 2048,
    pattern: '^https?://',
  })
  @IsString({ message: 'url_originale doit être une chaîne de caractères.' })
  url_originale!: string;

  @ApiPropertyOptional({
    description:
      'Alias facultatif : 4 à 12 caractères parmi 0-9 et a-z, hors codes réservés.',
    example: 'systeme1',
    pattern: '^[0-9a-z]{4,12}$',
  })
  @IsOptional()
  @IsString({ message: 'code doit être une chaîne de caractères.' })
  code?: string;

  @ApiPropertyOptional({
    description: 'Date d’expiration facultative, strictement dans le futur.',
    example: '2027-06-30T23:59:59Z',
    format: 'date-time',
  })
  @IsOptional()
  @IsString({ message: 'expire_le doit être une chaîne de caractères.' })
  expire_le?: string;
}
