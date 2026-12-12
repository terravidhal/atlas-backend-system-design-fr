import { ForbiddenException } from '@nestjs/common';

// Un refus de droit est une décision métier : la requête est comprise, la
// session est valide, mais l'utilisateur n'a pas le droit d'aller plus loin.
// On renvoie donc 403 et non 401 : se reconnecter ne changerait rien.
//
// Le corps suit la RFC 9457. `instance` est facultatif : le filtre global le
// remplit avec le chemin réel quand l'appelant ne le fournit pas.
export function accesRefuse(
  detail: string,
  instance?: string,
): ForbiddenException {
  const probleme: Record<string, unknown> = {
    type: 'https://exemple.test/problem/acces-refuse',
    title: 'Accès refusé',
    status: 403,
    detail,
  };

  if (instance) {
    probleme.instance = instance;
  }

  return new ForbiddenException(probleme);
}
