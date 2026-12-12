import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsString,
  Length,
  MaxLength,
  MinLength,
} from 'class-validator';

// Un DTO (Data Transfer Object) décrit le corps attendu par une route.
// Les décorateurs de `class-validator` refusent une entrée invalide avec un 400
// avant que le service ne soit appelé.
export class CreerUtilisateurDto {
  // On normalise l'email avant de le valider : les espaces autour sont retirés
  // et les majuscules deviennent des minuscules. Ainsi, deux écritures du même
  // email ne créent pas deux comptes.
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail({}, { message: "L'email n'est pas valide." })
  @MaxLength(254, { message: "L'email ne doit pas dépasser 254 caractères." })
  email!: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Le nom est obligatoire.' })
  @Length(1, 120, {
    message: 'Le nom doit contenir entre 1 et 120 caractères.',
  })
  nom!: string;

  // Le mot de passe n'est ni coupé ni transformé : ses espaces font partie de
  // la valeur secrète. La longueur minimale suit la recommandation de l'OWASP
  // et du NIST pour les mots de passe sans règle de composition imposée.
  @IsString({ message: 'Le mot de passe est obligatoire.' })
  @MinLength(12, {
    message: 'Le mot de passe doit contenir au moins 12 caractères.',
  })
  @MaxLength(200, {
    message: 'Le mot de passe ne doit pas dépasser 200 caractères.',
  })
  mot_de_passe!: string;
}
