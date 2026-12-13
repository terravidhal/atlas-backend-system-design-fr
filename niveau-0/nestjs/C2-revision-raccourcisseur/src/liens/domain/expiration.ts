import { erreurDeChamp } from '../../common/erreurs/erreur-champ.js';

// Une date d'expiration facultative doit être une date ISO 8601 valide et
// strictement future. Une date passée serait acceptée par la base mais le lien
// serait expiré dès sa création : on préfère refuser la requête.
export function validerExpiration(
  valeur: string | undefined | null,
  maintenant = new Date(),
): Date | null {
  if (valeur === undefined || valeur === null || valeur === '') {
    return null;
  }

  if (!/^\d{4}-\d{2}-\d{2}T/.test(valeur)) {
    throw erreurDeChamp(
      "La date d'expiration doit être au format ISO 8601 date-time.",
      '#/expire_le',
    );
  }

  const date = new Date(valeur);

  if (Number.isNaN(date.getTime())) {
    throw erreurDeChamp(
      "La date d'expiration est invalide.",
      '#/expire_le',
    );
  }

  if (date.getTime() <= maintenant.getTime()) {
    throw erreurDeChamp(
      "La date d'expiration doit être strictement dans le futur.",
      '#/expire_le',
    );
  }

  return date;
}
