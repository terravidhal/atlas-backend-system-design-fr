import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Matches, Max, Min } from 'class-validator';
import { CODE_PATTERN } from '../domain/code-court.js';

export class ListLiensQueryDto {
  @ApiPropertyOptional({
    description: 'Numéro de page, à partir de 1.',
    minimum: 1,
    default: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'page doit être un entier.' })
  @Min(1, { message: 'page doit être supérieur ou égal à 1.' })
  page = 1;

  @ApiPropertyOptional({
    description: 'Nombre d’éléments par page.',
    minimum: 1,
    maximum: 100,
    default: 20,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'limit doit être un entier.' })
  @Min(1, { message: 'limit doit être supérieur ou égal à 1.' })
  @Max(100, { message: 'limit doit être inférieur ou égal à 100.' })
  limit = 20;

  @ApiPropertyOptional({
    description: 'Ordre de tri. Le signe moins indique un ordre décroissant.',
    enum: ['cree_le', '-cree_le'],
    default: '-cree_le',
  })
  @IsOptional()
  @IsIn(['cree_le', '-cree_le'], {
    message: 'sort doit valoir cree_le ou -cree_le.',
  })
  sort: 'cree_le' | '-cree_le' = '-cree_le';

  @ApiPropertyOptional({
    description: 'Filtre exact sur le code court.',
    pattern: '^[0-9a-z]{4,12}$',
    example: 'systeme1',
  })
  @IsOptional()
  @IsString({ message: 'code doit être une chaîne de caractères.' })
  @Matches(CODE_PATTERN, {
    message: 'code doit contenir de 4 à 12 caractères parmi 0-9 et a-z.',
  })
  code?: string;
}
