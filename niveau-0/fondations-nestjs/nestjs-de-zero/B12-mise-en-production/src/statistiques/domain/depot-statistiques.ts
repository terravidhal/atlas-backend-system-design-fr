// Le domaine des statistiques ne dépend ni de TypeORM ni de PostgreSQL.
// Il décrit seulement les nombres que l'API expose, puis l'infrastructure
// décide comment les calculer.

export interface TotalParEtat {
  etat: string;
  total: number;
}

export interface TotalParCategorie {
  id: number;
  nom: string;
  slug: string;
  total: number;
}

// Statistiques publiques du catalogue. Toutes les valeurs ne comptent que les
// matériels visibles : une fiche masquée ne doit pas apparaître dans un chiffre
// affiché à l'extérieur.
export interface StatistiquesMateriels {
  total_visibles: number;
  total_categories: number;
  par_etat: TotalParEtat[];
  par_categorie: TotalParCategorie[];
  sans_categorie: number;
  derniere_publication_le: string | null;
}

export interface DepotStatistiques {
  calculerMateriels(): Promise<StatistiquesMateriels>;
}

// Jeton d'injection : le service dépend du contrat, pas de l'adaptateur.
export const DEPOT_STATISTIQUES = Symbol('DEPOT_STATISTIQUES');
