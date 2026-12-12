import { erreurDeChamp } from '../../common/application-error.js';

export function validerExpiration(
  valeur: string | undefined,
  maintenant = new Date(),
): Date | null {
  if (valeur === undefined || valeur === null || valeur === '') {
    return null;
  }

  if (!/^\d{4}-\d{2}-\d{2}T/.test(valeur)) {
    throw erreurDeChamp(
      400,
      'DATE_EXPIRATION_INVALIDE',
      'La date d’expiration doit être au format ISO 8601 date-time.',
      '#/expire_le',
    );
  }

  const date = new Date(valeur);
  if (Number.isNaN(date.getTime())) {
    throw erreurDeChamp(
      400,
      'DATE_EXPIRATION_INVALIDE',
      'La date d’expiration est invalide.',
      '#/expire_le',
    );
  }

  if (date.getTime() <= maintenant.getTime()) {
    throw erreurDeChamp(
      400,
      'DATE_EXPIRATION_INVALIDE',
      'La date d’expiration doit être strictement dans le futur.',
      '#/expire_le',
    );
  }

  return date;
}
