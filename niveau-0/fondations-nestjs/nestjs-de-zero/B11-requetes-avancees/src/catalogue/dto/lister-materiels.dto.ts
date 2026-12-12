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
  ETATS_MATERIEL,
  TRIS_MATERIEL,
  type EtatMateriel,
  type TriMateriel,
} from '../domain/depot-materiel.js';
import { PaginationDto } from './pagination.dto.js';

// Filtres facultatifs du catalogue. Chaque valeur venue de l'URL est nettoyée
// avant la validation : espaces retirés, minuscules. Un slug ou un état inconnu
// ne casse pas la requête ; il est refusé en 400 par le DTO.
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

  // Recherche libre sur le nom et la description. Deux caractères minimum :
  // en dessous, un index trigramme n'apporte rien et la recherche serait
  // tellement large qu'elle ramènerait presque tout le catalogue.
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsString({ message: 'La recherche doit être une chaîne.' })
  @MinLength(2, {
    message: 'La recherche doit contenir au moins 2 caractères.',
  })
  @MaxLength(80, {
    message: 'La recherche ne doit pas dépasser 80 caractères.',
  })
  q?: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsIn([...ETATS_MATERIEL], {
    message: "L'état doit valoir neuf, bon ou use.",
  })
  etat?: EtatMateriel;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsIn([...TRIS_MATERIEL], {
    message: 'Le tri doit valoir recent ou nom.',
  })
  tri: TriMateriel = 'recent';
}
