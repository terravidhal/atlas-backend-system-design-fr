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
import { CODE_PATTERN } from '../domain/code-court.js';

const SLUG_ETIQUETTE = /^[a-z0-9-]{1,40}$/;

function normaliserSlug(valeur: unknown): unknown {
  return typeof valeur === 'string' ? valeur.trim().toLowerCase() : valeur;
}

// Corps de POST /liens. Le DTO vérifie la forme ; le service vérifie les règles
// métier plus fines (schéma réel de l'URL, date future, code réservé).
export class CreerLienDto {
  @IsString({ message: 'url_originale doit être une chaîne de caractères.' })
  @MinLength(1, { message: "url_originale ne doit pas être vide." })
  @MaxLength(2048, {
    message: 'url_originale ne doit pas dépasser 2048 caractères.',
  })
  url_originale!: string;

  @IsOptional()
  @IsString({ message: 'code doit être une chaîne de caractères.' })
  @Matches(CODE_PATTERN, {
    message: 'code doit contenir de 4 à 12 caractères parmi 0-9 et a-z.',
  })
  code?: string;

  @IsOptional()
  @IsString({ message: 'expire_le doit être une chaîne de caractères.' })
  expire_le?: string | null;

  // Facultatif : jusqu'à cinq étiquettes par lien. Les slugs existants sont
  // réutilisés ; un slug inconnu est créé avec un nom lisible.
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
