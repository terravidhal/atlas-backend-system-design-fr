// Notion 8 — DTO et class-validator.
//
// Une interface décrit la forme attendue, mais ne vérifie rien à l'exécution.
// Un DTO est une classe : ses décorateurs restent dans le JavaScript et
// `ValidationPipe` les lit pour refuser une entrée invalide avec un 400.
// Extraits du chapitre B12.

import 'reflect-metadata';
import { Transform, Type } from 'class-transformer';
import {
  IsEmail,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

// Chapitre B12, src/utilisateurs/dto/creer-utilisateur.dto.ts.
export class CreerUtilisateurDto {
  // L'email est normalisé avant d'être validé. Le décorateur `@Transform`
  // s'exécute avant `@IsEmail`.
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail({}, { message: "L'email n'est pas valide." })
  @MaxLength(254, { message: "L'email ne doit pas dépasser 254 caractères." })
  email!: string;

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: 'Le nom est obligatoire.' })
  @Length(1, 120, {
    message: 'Le nom doit contenir entre 1 et 120 caractères.',
  })
  nom!: string;

  // Le mot de passe n'est ni coupé ni transformé : ses espaces font partie de
  // la valeur secrète.
  @IsString({ message: 'Le mot de passe est obligatoire.' })
  @MinLength(12, {
    message: 'Le mot de passe doit contenir au moins 12 caractères.',
  })
  @MaxLength(200, {
    message: 'Le mot de passe ne doit pas dépasser 200 caractères.',
  })
  mot_de_passe!: string;
}

// Chapitre B12, src/catalogue/dto/creer-materiel.dto.ts.
export class CreerMaterielDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: 'Le nom est obligatoire.' })
  @Length(1, 120, {
    message: 'Le nom doit contenir entre 1 et 120 caractères.',
  })
  nom!: string;

  @IsIn(['neuf', 'bon', 'use'], {
    message: "L'état doit valoir neuf, bon ou use.",
  })
  etat!: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() || null : value,
  )
  @IsString({ message: 'La description doit être une chaîne.' })
  @MaxLength(2000, {
    message: 'La description ne doit pas dépasser 2000 caractères.',
  })
  description?: string | null;
}

// Chapitre B12, src/catalogue/dto/pagination.dto.ts.
// Les query strings arrivent en texte. `@Type(() => Number)` convertit `"2"`
// en `2` avant que `@IsInt` ne vérifie la valeur.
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
