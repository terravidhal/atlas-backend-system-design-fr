// Le domaine des tentatives de connexion ne stocke pas les emails en clair.
// Il reçoit une empreinte (un hash) qui sert de clé de comptage. Ainsi, même
// une base lue par un attaquant ne révèle pas quels emails ont été essayés.
export interface DepotTentativeConnexion {
  // Compte les échecs enregistrés depuis une date donnée.
  compterEchecsRecents(cleEmail: string, depuis: Date): Promise<number>;

  // Enregistre un échec après une tentative refusée.
  enregistrerEchec(cleEmail: string): Promise<void>;

  // Efface les échecs après une connexion réussie.
  reinitialiser(cleEmail: string): Promise<void>;
}

export const DEPOT_TENTATIVE_CONNEXION = Symbol('DEPOT_TENTATIVE_CONNEXION');
