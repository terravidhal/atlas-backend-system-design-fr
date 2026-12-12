// Forme publique d'un utilisateur. Elle ne contient jamais le hash du mot de
// passe : le domaine ne peut donc pas le renvoyer par erreur.
export interface UtilisateurVue {
  id: number;
  email: string;
  nom: string;
  role: string;
  statut: string;
  creeLe: Date;
}

// Données nécessaires pour enregistrer un nouveau compte.
// Le mot de passe arrive déjà haché : le dépôt ne voit jamais le mot de passe
// en clair.
export interface NouvelUtilisateur {
  email: string;
  nom: string;
  motDePasseHash: string;
}

export interface DepotUtilisateur {
  trouverParEmail(email: string): Promise<UtilisateurVue | null>;
  creer(donnees: NouvelUtilisateur): Promise<UtilisateurVue>;
}

export const DEPOT_UTILISATEUR = Symbol('DEPOT_UTILISATEUR');
