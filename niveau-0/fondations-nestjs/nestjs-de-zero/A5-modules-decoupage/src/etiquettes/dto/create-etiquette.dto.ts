import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

// DTO de création d'une étiquette.
// Le nom est obligatoire ; la couleur est facultative mais, si elle est
// présente, elle doit être un code hexadécimal à six chiffres (#a1b2c3).
export class CreateEtiquetteDto {
  @IsString({ message: 'Le nom doit être une chaîne de caractères.' })
  @IsNotEmpty({ message: 'Le nom est obligatoire.' })
  @MaxLength(40, {
    message: 'Le nom ne doit pas dépasser 40 caractères.',
  })
  nom: string;

  @IsOptional()
  @IsString({ message: 'La couleur doit être une chaîne de caractères.' })
  @Matches(/^#[0-9a-fA-F]{6}$/, {
    message: 'La couleur doit ressembler à #a1b2c3.',
  })
  couleur?: string;
}
