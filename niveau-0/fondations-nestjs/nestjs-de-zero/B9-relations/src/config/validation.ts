import { ValidationPipe } from '@nestjs/common';

// Cette configuration est utilisée par l'application et par les tests e2e.
// La garder dans un seul fichier évite que le test accepte une entrée que
// l'application refuse, ou l'inverse.
export function creerPipeValidation(): ValidationPipe {
  return new ValidationPipe({
    // `whitelist` supprime les propriétés non déclarées dans le DTO.
    // `forbidNonWhitelisted` transforme cette suppression en erreur 400 :
    // une faute de frappe dans le corps de la requête ne passe pas en silence.
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  });
}
