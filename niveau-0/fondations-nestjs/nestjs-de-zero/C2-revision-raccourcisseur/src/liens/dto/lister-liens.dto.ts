import { Transform } from 'class-transformer';
import {
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import {
  STATUTS_LIEN,
  TRIS_LIEN,
  type StatutFiltre,
  type TriLien,
} from '../domain/depot-lien.js';
import { PaginationDto } from './pagination.dto.js';

const SLUG_ETIQUETTE = /^[a-z0-9-]{1,40}$/;

function minuscules(valeur: unknown): unknown {
  return typeof valeur === 'string' ? valeur.trim().toLowerCase() : valeur;
}

// Filtres facultatifs de la liste. Chaque valeur venue de l'URL est nettoyée
// avant la validation : espaces retirés, minuscules. Une valeur inconnue est
// refusée en 400 par le DTO.
export class ListerLiensDto extends PaginationDto {
  // Recherche libre dans le code et l'URL d'origine. Deux caractères minimum :
  // en dessous, un index trigramme n'apporte rien.
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => minuscules(value))
  @IsString({ message: 'La recherche doit être une chaîne.' })
  @MinLength(2, {
    message: 'La recherche doit contenir au moins 2 caractères.',
  })
  @MaxLength(80, {
    message: 'La recherche ne doit pas dépasser 80 caractères.',
  })
  q?: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) => minuscules(value))
  @IsIn([...STATUTS_LIEN], {
    message: 'Le statut doit valoir actif, expire ou supprime.',
  })
  statut?: StatutFiltre;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) => minuscules(value))
  @IsString({ message: "L'étiquette doit être une chaîne." })
  @Matches(SLUG_ETIQUETTE, {
    message:
      "L'étiquette doit contenir seulement des minuscules, des chiffres et des tirets.",
  })
  etiquette?: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) => minuscules(value))
  @IsIn([...TRIS_LIEN], {
    message: 'Le tri doit valoir recent, ancien ou code.',
  })
  tri: TriLien = 'recent';
}
