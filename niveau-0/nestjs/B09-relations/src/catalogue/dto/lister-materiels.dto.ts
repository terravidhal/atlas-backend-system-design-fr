import { Transform } from 'class-transformer';
import { IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { PaginationDto } from './pagination.dto.js';

// Filtre facultatif du catalogue. Le slug est normalisé comme à la création
// d'une catégorie : espaces retirés, minuscules. Un slug inconnu ne casse pas
// la requête, il renvoie simplement une page vide.
export class ListerMaterielsDto extends PaginationDto {
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsString({ message: 'La catégorie doit être une chaîne.' })
  @MaxLength(80, {
    message: 'La catégorie ne doit pas dépasser 80 caractères.',
  })
  @Matches(/^[a-z0-9-]+$/, {
    message:
      'La catégorie doit contenir seulement des minuscules, des chiffres et des tirets.',
  })
  categorie?: string;
}
