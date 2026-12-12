// Le domaine décrit seulement ce dont il a besoin : transformer un mot de
// passe en empreinte, puis vérifier un mot de passe contre une empreinte.
// Il ne sait pas si l'implémentation utilise Argon2id, bcrypt ou un autre
// algorithme.
export interface HacheurMotDePasse {
  hacher(motDePasse: string): Promise<string>;

  // Renvoie `true` si le mot de passe correspond au hash, `false` sinon.
  // Une empreinte illisible ne doit pas faire planter la connexion : elle
  // compte comme un échec.
  verifier(empreinte: string, motDePasse: string): Promise<boolean>;

  // Vérifie un mot de passe contre une empreinte factice. On l'appelle quand
  // l'email est inconnu pour que le temps de réponse ressemble à celui d'un
  // compte existant. Cela évite de révéler l'existence d'un compte par la
  // durée de la réponse.
  verifierFactice(motDePasse: string): Promise<void>;
}

// Jeton d'injection : le service dépend de ce symbole, pas d'une classe
// concrète. Un test peut donc fournir une doublure rapide.
export const HACHEUR_MOT_DE_PASSE = Symbol('HACHEUR_MOT_DE_PASSE');
