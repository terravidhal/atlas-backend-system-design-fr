import { erreurDeChamp } from '../../common/erreurs/erreur-champ.js';

export const LONGUEUR_MAX_URL = 2048;

// Une URL de destination doit être absolue, en http ou https, et ne doit pas
// contenir d'identifiants. Ces règles sont aussi posées par des contraintes
// SQL : le DTO et le domaine donnent un message clair, la base reste la
// dernière protection.
export function validerUrlOriginale(url: string): string {
  if (url.length < 1 || url.length > LONGUEUR_MAX_URL) {
    throw erreurDeChamp(
      `L'URL doit contenir de 1 à ${LONGUEUR_MAX_URL} caractères.`,
      '#/url_originale',
    );
  }

  if (!/^https?:\/\//i.test(url)) {
    throw erreurDeChamp(
      "L'URL doit commencer par http:// ou https://.",
      '#/url_originale',
    );
  }

  for (const caractere of url) {
    const code = caractere.codePointAt(0) ?? 0;

    if (code <= 0x20 || code === 0x7f) {
      throw erreurDeChamp(
        "L'URL ne doit contenir aucun espace ni caractère de contrôle.",
        '#/url_originale',
      );
    }
  }

  let analysee: URL;

  try {
    analysee = new URL(url);
  } catch {
    throw erreurDeChamp(
      "L'URL n'est pas une URL absolue valide.",
      '#/url_originale',
    );
  }

  if (analysee.protocol !== 'http:' && analysee.protocol !== 'https:') {
    throw erreurDeChamp(
      'Seuls les schémas http et https sont autorisés.',
      '#/url_originale',
    );
  }

  if (analysee.username || analysee.password) {
    throw erreurDeChamp(
      "L'URL ne doit pas contenir d'identifiants (utilisateur:motdepasse@hôte).",
      '#/url_originale',
    );
  }

  return url;
}
