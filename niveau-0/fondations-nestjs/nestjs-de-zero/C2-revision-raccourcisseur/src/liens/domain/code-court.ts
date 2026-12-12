import { randomInt } from 'node:crypto';
import { erreurDeChamp } from '../../common/erreurs/erreur-champ.js';

export const CODE_PATTERN = /^[0-9a-z]{4,12}$/;

// Codes réservés : ils correspondent à des routes de l'API. Un alias ne doit
// pas pouvoir les masquer.
export const CODES_RESERVES = new Set([
  'api',
  'docs',
  'etiquettes',
  'liens',
  'sante',
  'sessions',
  'statistiques',
  'utilisateurs',
]);

const ALPHABET_BASE36 = '0123456789abcdefghijklmnopqrstuvwxyz';

export function codeValide(code: string): boolean {
  return CODE_PATTERN.test(code) && !CODES_RESERVES.has(code);
}

export function validerCodeCourt(code: string): string {
  if (CODES_RESERVES.has(code)) {
    throw erreurDeChamp(
      `Le code « ${code} » est réservé par l'API.`,
      '#/code',
    );
  }

  if (!CODE_PATTERN.test(code)) {
    throw erreurDeChamp(
      'Le code doit contenir de 4 à 12 caractères parmi 0-9 et a-z.',
      '#/code',
    );
  }

  return code;
}

// Huit caractères Base36 donnent environ 2,8 billions de combinaisons. C'est
// assez pour que les codes générés ne soient pas devinables à l'échelle du
// projet, sans ajouter de dépendance.
export function genererCodeCourt(longueur = 8): string {
  let code = '';

  for (let index = 0; index < longueur; index += 1) {
    code += ALPHABET_BASE36[randomInt(0, ALPHABET_BASE36.length)];
  }

  if (!CODE_PATTERN.test(code)) {
    throw new Error('Le code court généré est invalide.');
  }

  return code;
}
