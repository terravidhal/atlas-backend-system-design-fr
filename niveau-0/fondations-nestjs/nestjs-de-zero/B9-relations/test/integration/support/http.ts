// Petite forme structurelle d'une réponse HTTP. On évite de dépendre du type
// complet de Supertest pour garder l'aide lisible.
interface ReponseAvecEntetes {
  headers: Record<string, string | string[] | undefined>;
}

// Une connexion réussie renvoie un en-tête `Set-Cookie`. On garde seulement la
// paire `session=...`, exactement ce qu'un navigateur renverrait ensuite.
export function valeurCookie(reponse: ReponseAvecEntetes): string {
  const brut = enteteSetCookie(reponse);

  if (!brut) {
    throw new Error('La réponse ne contient pas de cookie de session.');
  }

  return brut.split(';')[0];
}

export function enteteSetCookie(
  reponse: ReponseAvecEntetes,
): string | undefined {
  const entete = reponse.headers['set-cookie'];

  return Array.isArray(entete) ? entete[0] : entete;
}
