// Le domaine décrit seulement ce dont il a besoin : transformer un mot de
// passe en empreinte. Il ne sait pas si l'implémentation utilise Argon2id,
// bcrypt ou un autre algorithme.
export interface HacheurMotDePasse {
  hacher(motDePasse: string): Promise<string>;
}

// Jeton d'injection : le service dépend de ce symbole, pas d'une classe
// concrète. Un test peut donc fournir une doublure rapide.
export const HACHEUR_MOT_DE_PASSE = Symbol('HACHEUR_MOT_DE_PASSE');
