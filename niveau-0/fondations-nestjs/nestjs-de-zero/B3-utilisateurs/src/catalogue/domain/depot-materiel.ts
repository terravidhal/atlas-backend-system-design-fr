// Le domaine ne connaît ni TypeORM ni PostgreSQL.
// Il décrit ce dont le service a besoin, et l'infrastructure fournit la réponse.
export interface MaterielVue {
  id: number;
  proprietaireId: number;
  nom: string;
  etat: string;
  description: string | null;
  creeLe: Date;
}

export interface DepotMateriel {
  listerVisibles(): Promise<MaterielVue[]>;
  trouverVisibleParId(id: number): Promise<MaterielVue | null>;
}

// Jeton d'injection : le service dépend de ce symbole, pas d'une classe
// concrète. On peut donc remplacer l'implémentation dans un test.
export const DEPOT_MATERIEL = Symbol('DEPOT_MATERIEL');
