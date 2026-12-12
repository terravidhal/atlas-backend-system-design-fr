import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

// Pagination de la liste d'administration. Les bornes sont les mêmes que
// celles du catalogue : une page ne doit pas pouvoir demander toute la table.
export class ListerUtilisateursDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Le numéro de page doit être un entier.' })
  @Min(1, { message: 'Le numéro de page doit être au moins 1.' })
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'La taille de page doit être un entier.' })
  @Min(1, { message: 'La taille de page doit être au moins 1.' })
  @Max(50, { message: 'La taille de page ne doit pas dépasser 50.' })
  taille: number = 10;
}
