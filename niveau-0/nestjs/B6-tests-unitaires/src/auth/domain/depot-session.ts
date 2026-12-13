// Le domaine des sessions ne connaît ni TypeORM ni PostgreSQL.
// Il décrit seulement ce que le service a besoin de stocker et de relire.

// Une session telle qu'elle est enregistrée. Le jeton en clair n'est jamais
// stocké : seule son empreinte (un hash SHA-256) est conservée.
export interface SessionEnregistree {
  id: number;
  utilisateurId: number;
  jetonHash: string;
  expireLe: Date;
}

export interface NouvelleSession {
  utilisateurId: number;
  jetonHash: string;
  expireLe: Date;
}

export interface DepotSession {
  creer(donnees: NouvelleSession): Promise<void>;

  trouverParJetonHash(jetonHash: string): Promise<SessionEnregistree | null>;

  supprimerParJetonHash(jetonHash: string): Promise<void>;
}

// Jeton d'injection : le service dépend de ce symbole, pas d'une classe
// concrète. Un test peut donc fournir une doublure en mémoire.
export const DEPOT_SESSION = Symbol('DEPOT_SESSION');
