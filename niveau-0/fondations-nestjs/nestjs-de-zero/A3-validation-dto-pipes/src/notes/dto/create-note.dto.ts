import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

// Un DTO (Data Transfer Object) décrit la forme exacte du corps accepté.
// Les décorateurs sont lus à l'exécution par ValidationPipe : contrairement
// à une interface TypeScript, ils vérifient réellement les données reçues.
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
}
