import { Transform } from 'class-transformer';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

// Corps attendu par POST /sessions.
export class ConnexionDto {
  // Même normalisation qu'à la création du compte : sans espaces autour et en
  // minuscules. Le mot de passe, lui, n'est jamais transformé.
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail({}, { message: "L'email n'est pas valide." })
  @MaxLength(254, { message: "L'email ne doit pas dépasser 254 caractères." })
  email!: string;

  // À la connexion, on n'impose pas la longueur minimale de création : on
  // vérifie seulement que la valeur est une chaîne non vide. La règle de
  // composition appartient au moment où le mot de passe est choisi.
  @IsString({ message: 'Le mot de passe est obligatoire.' })
  @MinLength(1, { message: 'Le mot de passe est obligatoire.' })
  @MaxLength(200, {
    message: 'Le mot de passe ne doit pas dépasser 200 caractères.',
  })
  mot_de_passe!: string;
}
