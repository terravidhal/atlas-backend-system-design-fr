// Le domaine ne connaît ni TypeORM ni PostgreSQL.
// Il décrit ce dont le service a besoin, et l'infrastructure fournit la réponse.

export interface ProprietaireVue {
  id: number;
  nom: string;
}

export interface EtiquetteVue {
  id: number;
  nom: string;
  slug: string;
}

export interface LienVue {
  id: string;
  code: string;
  urlOriginale: string;
  expireLe: Date | null;
  supprimeLe: Date | null;
  proprietaireId: number;
  proprietaire: ProprietaireVue;
  etiquettes: EtiquetteVue[];
  creeLe: Date;
}

export interface StatistiquesLien {
  totalClics: number;
  premierClicLe: Date | null;
  dernierClicLe: Date | null;
}

// Les filtres de statut sont fermés : une valeur inconnue est refusée par le
// DTO avant d'atteindre le dépôt.
export const STATUTS_LIEN = ['actif', 'expire', 'supprime'] as const;

export type StatutFiltre = (typeof STATUTS_LIEN)[number];

// Trois tris utiles : deux sur la date, un sur le code pour retrouver un lien.
export const TRIS_LIEN = ['recent', 'ancien', 'code'] as const;

export type TriLien = (typeof TRIS_LIEN)[number];

export interface FiltresLiens {
  page: number;
  taille: number;
  q?: string;
  statut?: StatutFiltre;
  etiquette?: string;
  tri: TriLien;
}

export interface PageLiens {
  elements: LienVue[];
  total: number;
}

// Vue minimale réservée au contrôle des droits. Elle ne contient ni le nom ni
// les relations : le service n'a besoin que du propriétaire pour décider.
export interface LienGestion {
  id: string;
  proprietaireId: number;
}

export interface NouveauLien {
  proprietaireId: number;
  code: string;
  urlOriginale: string;
  expireLe: Date | null;
  etiquettes: string[];
}

// Un champ absent (`undefined`) reste inchangé. Le code n'est jamais modifiable :
// il identifie le lien et peut déjà être partagé.
export interface ChangementsLien {
  urlOriginale?: string;
  expireLe?: Date | null;
  etiquettes?: string[];
}

export interface DepotLien {
  // Une seule méthode porte la page : filtres, recherche, tri et pagination
  // sont appliqués dans la même requête SQL.
  lister(filtres: FiltresLiens): Promise<PageLiens>;
  trouverVueParId(id: string): Promise<LienVue | null>;
  trouverParCode(code: string): Promise<LienVue | null>;
  trouverPourGestion(id: string): Promise<LienGestion | null>;
  creer(donnees: NouveauLien): Promise<LienVue>;
  modifier(id: string, changements: ChangementsLien): Promise<LienVue>;
  supprimer(id: string): Promise<void>;
  enregistrerClic(lienId: string): Promise<void>;
  statistiquesLien(lienId: string): Promise<StatistiquesLien>;
  listerEtiquettes(): Promise<EtiquetteVue[]>;
}

// Jeton d'injection : le service dépend de ce symbole, pas d'une classe
// concrète. On peut donc remplacer l'implémentation dans un test.
export const DEPOT_LIEN = Symbol('DEPOT_LIEN');
