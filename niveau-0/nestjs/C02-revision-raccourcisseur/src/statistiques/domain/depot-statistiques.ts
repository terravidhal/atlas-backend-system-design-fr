// Le domaine des statistiques ne dépend ni de TypeORM ni de PostgreSQL.
// Il décrit seulement les nombres que l'API expose, puis l'infrastructure
// décide comment les calculer.

export interface TotalParEtiquette {
  id: number;
  nom: string;
  slug: string;
  total_liens: number;
}

// Statistiques publiques du raccourcisseur. Toutes les valeurs qui décrivent
// les liens ne comptent que les liens actifs : un lien supprimé ou expiré ne
// doit pas gonfler le catalogue visible.
export interface StatistiquesLiens {
  total_liens: number;
  total_liens_actifs: number;
  total_clics: number;
  total_etiquettes: number;
  par_etiquette: TotalParEtiquette[];
  clics_derniers_7_jours: number;
}

export interface DepotStatistiques {
  calculerLiens(): Promise<StatistiquesLiens>;
}

// Jeton d'injection : le service dépend du contrat, pas de l'adaptateur.
export const DEPOT_STATISTIQUES = Symbol('DEPOT_STATISTIQUES');
