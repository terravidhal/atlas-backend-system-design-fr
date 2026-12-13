import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

// Les valeurs d'une URL arrivent sous forme de texte. `@Type` les convertit en
// nombre avant la validation. Sans cette conversion, `"2"` ne serait pas un
// entier pour `class-validator`.
export class PaginationDto {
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
