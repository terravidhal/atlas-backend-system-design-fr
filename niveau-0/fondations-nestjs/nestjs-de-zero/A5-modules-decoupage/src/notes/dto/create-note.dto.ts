import {
  ArrayUnique,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

// DTO de création d'une note.
// Les étiquettes sont une liste facultative d'identifiants entiers.
export class CreateNoteDto {
  @IsString({ message: 'Le titre doit être une chaîne de caractères.' })
  @IsNotEmpty({ message: 'Le titre est obligatoire.' })
  @MaxLength(120, {
    message: 'Le titre ne doit pas dépasser 120 caractères.',
  })
  titre: string;

  @IsString({ message: 'Le contenu doit être une chaîne de caractères.' })
  @IsNotEmpty({ message: 'Le contenu est obligatoire.' })
  @MaxLength(5000, {
    message: 'Le contenu ne doit pas dépasser 5000 caractères.',
  })
  contenu: string;

  // `@IsOptional()` laisse passer l'absence du champ.
  // S'il est présent, il doit être un tableau d'entiers uniques.
  @IsOptional()
  @IsArray({ message: 'Les étiquettes doivent être un tableau.' })
  @IsInt({
    each: true,
    message: 'Chaque étiquette doit être un identifiant entier.',
  })
  @ArrayUnique({
    message: 'Un identifiant d’étiquette ne peut pas apparaître deux fois.',
  })
  etiquetteIds?: number[];
}
