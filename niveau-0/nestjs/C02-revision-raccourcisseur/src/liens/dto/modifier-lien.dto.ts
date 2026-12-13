import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

const SLUG_ETIQUETTE = /^[a-z0-9-]{1,40}$/;

function normaliserSlug(valeur: unknown): unknown {
  return typeof valeur === 'string' ? valeur.trim().toLowerCase() : valeur;
}

// Corps de PATCH /liens/{id}. Tous les champs sont facultatifs, mais au moins
// un doit être présent : le service refuse une modification vide. Le code est
// volontairement absent : il est immuable.
export class ModifierLienDto {
  @IsOptional()
  @IsString({ message: 'url_originale doit être une chaîne de caractères.' })
  @MinLength(1, { message: "url_originale ne doit pas être vide." })
  @MaxLength(2048, {
    message: 'url_originale ne doit pas dépasser 2048 caractères.',
  })
  url_originale?: string;

  // `null` efface l'expiration. Une chaîne doit être une date future, vérifiée
  // par le service.
  @IsOptional()
  @IsString({ message: 'expire_le doit être une chaîne ou null.' })
  expire_le?: string | null;

  @IsOptional()
  @IsArray({ message: 'etiquettes doit être un tableau.' })
  @ArrayMaxSize(5, {
    message: 'Un lien ne peut pas avoir plus de 5 étiquettes.',
  })
  @Transform(({ value }: { value: unknown }) =>
    Array.isArray(value) ? value.map(normaliserSlug) : value,
  )
  @IsString({ each: true, message: 'Chaque étiquette doit être une chaîne.' })
  @Matches(SLUG_ETIQUETTE, {
    each: true,
    message:
      'Une étiquette doit contenir seulement des minuscules, des chiffres et des tirets (40 caractères maximum).',
  })
  etiquettes?: string[];
}
