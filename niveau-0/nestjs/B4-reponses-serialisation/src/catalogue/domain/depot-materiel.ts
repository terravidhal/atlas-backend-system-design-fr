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

// Une page de résultats. `total` compte toutes les lignes visibles, pas
// seulement celles de la page : le service peut ainsi calculer le nombre de
// pages sans refaire une requête.
export interface PageMateriels {
  elements: MaterielVue[];
  total: number;
}

export interface DepotMateriel {
  listerVisibles(page: number, taille: number): Promise<PageMateriels>;
  trouverVisibleParId(id: number): Promise<MaterielVue | null>;
}

// Jeton d'injection : le service dépend de ce symbole, pas d'une classe
// concrète. On peut donc remplacer l'implémentation dans un test.
export const DEPOT_MATERIEL = Symbol('DEPOT_MATERIEL');
