import { Transform } from 'class-transformer';
import {
  IsIn,
  IsOptional,
  IsString,
  Length,
  MaxLength,
} from 'class-validator';

// Corps de PATCH /materiels/:id. Tous les champs sont facultatifs : on ne
// modifie que ce qui est envoyé. Le service refuse un corps entièrement vide
// pour éviter une requête sans effet.
export class ModifierMaterielDto {
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: 'Le nom doit être une chaîne.' })
  @Length(1, 120, {
    message: 'Le nom doit contenir entre 1 et 120 caractères.',
  })
  nom?: string;

  @IsOptional()
  @IsIn(['neuf', 'bon', 'use'], {
    message: "L'état doit valoir neuf, bon ou use.",
  })
  etat?: string;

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
