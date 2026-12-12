// Le domaine ne connaît ni TypeORM ni PostgreSQL.
// Il décrit ce dont le service a besoin, et l'infrastructure fournit la réponse.

// Résumé du propriétaire affiché avec un matériel. On ne renvoie pas son email
// ni son hash : un catalogue public n'a pas besoin de ces données.
export interface ProprietaireVue {
  id: number;
  nom: string;
}

export interface CategorieVue {
  id: number;
  nom: string;
  slug: string;
}

export interface MaterielVue {
  id: number;
  proprietaireId: number;
  proprietaire: ProprietaireVue;
  nom: string;
  etat: string;
  description: string | null;
  categories: CategorieVue[];
  creeLe: Date;
}

// Les valeurs acceptées pour l'état sont fermées. Elles viennent de la
// contrainte CHECK de la migration 0001. On les répète ici pour que le filtre
// soit typé avant d'atteindre SQL.
export const ETATS_MATERIEL = ['neuf', 'bon', 'use'] as const;

export type EtatMateriel = (typeof ETATS_MATERIEL)[number];

// Deux tris utiles au catalogue : du plus récent au plus ancien, ou par nom.
export const TRIS_MATERIEL = ['recent', 'nom'] as const;

export type TriMateriel = (typeof TRIS_MATERIEL)[number];

// Tous les critères d'une page de catalogue, dans un seul objet. Le dépôt ne
// reçoit pas sept paramètres séparés : ajouter un filtre ne casse pas l'ordre
// des arguments.
export interface FiltresMateriels {
  page: number;
  taille: number;
  categorie?: string;
  q?: string;
  etat?: EtatMateriel;
  tri: TriMateriel;
}

// Une page de résultats. `total` compte toutes les lignes visibles, pas
// seulement celles de la page : le service peut ainsi calculer le nombre de
// pages sans refaire une requête.
export interface PageMateriels {
  elements: MaterielVue[];
  total: number;
}

// Vue minimale réservée au contrôle des droits. Elle ne contient ni le nom ni
// les relations : le service n'a besoin que du propriétaire pour décider.
export interface MaterielGestion {
  id: number;
  proprietaireId: number;
}

// Données d'un nouveau matériel. Le propriétaire vient toujours de la session,
// jamais du corps de la requête : un client ne choisit pas à qui appartient
// l'objet qu'il publie.
export interface NouveauMateriel {
  proprietaireId: number;
  nom: string;
  etat: string;
  description: string | null;
}

// Champs modifiables. Un champ absent (`undefined`) reste inchangé.
export interface ChangementsMateriel {
  nom?: string;
  etat?: string;
  description?: string | null;
}

export interface DepotMateriel {
  // Une seule méthode porte la page : filtres, recherche, tri et pagination
  // sont appliqués dans la même requête SQL.
  listerVisibles(filtres: FiltresMateriels): Promise<PageMateriels>;
  trouverVisibleParId(id: number): Promise<MaterielVue | null>;
  trouverPourGestion(id: number): Promise<MaterielGestion | null>;
  creer(donnees: NouveauMateriel): Promise<MaterielVue>;
  modifier(
    id: number,
    changements: ChangementsMateriel,
  ): Promise<MaterielVue>;
  supprimer(id: number): Promise<void>;
}

// Jeton d'injection : le service dépend de ce symbole, pas d'une classe
// concrète. On peut donc remplacer l'implémentation dans un test.
export const DEPOT_MATERIEL = Symbol('DEPOT_MATERIEL');
