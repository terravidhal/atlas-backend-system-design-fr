import { Transform } from 'class-transformer';
import {
  IsIn,
  IsOptional,
  IsString,
  Length,
  MaxLength,
} from 'class-validator';

// Corps de POST /materiels. Le propriétaire n'est pas dans le DTO : il vient
// de la session. Un client ne peut donc pas publier un objet au nom de
// quelqu'un d'autre.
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

  // Une description vide devient `null` : c'est la même chose qu'une absence
  // de description, et la colonne est nullable.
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
