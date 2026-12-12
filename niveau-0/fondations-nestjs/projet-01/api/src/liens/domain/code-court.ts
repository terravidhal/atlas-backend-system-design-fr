import { randomInt } from 'node:crypto';
import {
  ApplicationError,
  erreurDeChamp,
} from '../../common/application-error.js';

export const CODE_PATTERN = /^[0-9a-z]{4,12}$/;
export const CODES_RESERVES = new Set(['liens', 'sante', 'docs', 'api']);
const ALPHABET_BASE36 = '0123456789abcdefghijklmnopqrstuvwxyz';

export function codeValide(code: string): boolean {
  return CODE_PATTERN.test(code) && !CODES_RESERVES.has(code);
}

export function validerCodeCourt(code: string): string {
  if (CODES_RESERVES.has(code)) {
    throw erreurDeChamp(
      400,
      'CODE_RESERVE',
      `Le code « ${code} » est réservé par l’API.`,
      '#/code',
    );
  }
  if (!CODE_PATTERN.test(code)) {
    throw erreurDeChamp(
      400,
      'CODE_INVALIDE',
      'Le code doit contenir de 4 à 12 caractères parmi 0-9 et a-z.',
      '#/code',
    );
  }
  return code;
}

export function genererCodeCourt(longueur = 8): string {
  let code = '';
  for (let index = 0; index < longueur; index += 1) {
    code += ALPHABET_BASE36[randomInt(0, ALPHABET_BASE36.length)];
  }
  if (!CODE_PATTERN.test(code)) {
    throw new ApplicationError(
      500,
      'GENERATION_CODE_IMPOSSIBLE',
      'Le code court généré est invalide.',
    );
  }
  return code;
}
