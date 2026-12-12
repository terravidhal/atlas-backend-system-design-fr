import { BadRequestException, ValidationPipe } from '@nestjs/common';
import type { ValidationError } from 'class-validator';

// ValidationPipe produit par défaut une liste de messages. On la transforme
// en une réponse stable et lisible : un tableau `details` associe chaque
// champ invalide à ses messages en français.
function formaterErreurs(
  erreurs: ValidationError[],
): Array<{ champ: string; messages: string[] }> {
  return erreurs.map((erreur) => ({
    champ: erreur.property,
    messages: Object.entries(erreur.constraints ?? {}).map(
      ([regle, message]) =>
        // Ce message vient de class-validator et serait resté en anglais.
        // On le remplace par une phrase française pour rester cohérent.
        regle === 'whitelistValidation'
          ? `Le champ « ${erreur.property} » n'est pas autorisé.`
          : message,
    ),
  }));
}

// Le pipe est exporté dans une fonction pour pouvoir le brancher une seule
// fois dans AppModule. Les tests e2e qui importent AppModule héritent donc
// automatiquement de la validation.
export function creerValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    // Supprime les champs non déclarés dans le DTO.
    whitelist: true,
    // Renvoie 400 si le client envoie un champ inconnu, au lieu de l'ignorer.
    forbidNonWhitelisted: true,
    // Convertit la valeur reçue vers le type attendu par le DTO.
    transform: true,
    // Remplace la réponse d'erreur par défaut par un format plus lisible.
    exceptionFactory: (erreurs) =>
      new BadRequestException({
        statusCode: 400,
        error: 'Bad Request',
        message: 'La requête contient des données invalides.',
        details: formaterErreurs(erreurs),
      }),
  });
}
