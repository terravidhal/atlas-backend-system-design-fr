// Exercice 4 — corrigé.
//
// Énoncé : écrire le DTO de recherche du catalogue, avec les mêmes règles que
// B11/B12 : `q` optionnel, `etat` optionnel, `tri` par défaut.

import 'reflect-metadata';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { PaginationDto } from '../08-dto-validation/exemple.js';
import {
  ETATS_MATERIEL,
  type EtatMateriel,
  TRIS_MATERIEL,
  type TriMateriel,
} from '../05-unions-narrowing/exemple.js';

export class RechercheMaterielsDto extends PaginationDto {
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
