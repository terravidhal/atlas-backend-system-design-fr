import type { CookieOptions } from 'express';
import { estEnProduction } from '../../config/environnement.js';

// Nom du cookie de session, identique à celui du contrat OpenAPI.
export const NOM_COOKIE_SESSION = 'session';

// Lit un cookie précis dans l'en-tête `Cookie`. On n'ajoute pas de paquet :
// le format est simple et on veut voir exactement ce qui se passe.
export function lireCookie(
  entete: string | undefined,
  nom: string,
): string | null {
  if (!entete) {
    return null;
  }

  for (const partie of entete.split(';')) {
    const separateur = partie.indexOf('=');

    if (separateur === -1) {
      continue;
    }

    const cle = partie.slice(0, separateur).trim();

    if (cle === nom) {
      return decodeURIComponent(partie.slice(separateur + 1).trim());
    }
  }

  return null;
}

// Attributs du cookie de session.
// - HttpOnly : JavaScript ne peut pas lire le jeton, donc une faille XSS ne
//   suffit pas à le voler.
// - SameSite=Lax : le cookie n'est pas envoyé sur une requête POST venue d'un
//   autre site, ce qui réduit le risque de CSRF.
// - Secure : en production, le cookie ne circule que sur HTTPS.
// - Path=/ : le cookie sert toutes les routes de l'API.
export function optionsCookieSession(expireLe: Date): CookieOptions {
  return {
    ...optionsCookieCommune(),
    expires: expireLe,
  };
}

// Mêmes attributs, sans date d'expiration, pour effacer le cookie à la
// déconnexion. Le chemin doit être identique, sinon le navigateur garde
// l'ancien cookie.
export function optionsCookieEffacement(): CookieOptions {
  return optionsCookieCommune();
}

function optionsCookieCommune(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: estEnProduction(),
    path: '/',
  };
}
