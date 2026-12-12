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

// Vue interne, réservée au serveur. Elle contient le hash pour que le chapitre
// B4 puisse prouver que la sérialisation l'écarte avant l'envoi. Un client ne
// la voit jamais.
export interface UtilisateurDetail extends UtilisateurVue {
  motDePasseHash: string;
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
  trouverParId(id: number): Promise<UtilisateurDetail | null>;
  creer(donnees: NouvelUtilisateur): Promise<UtilisateurVue>;
}

export const DEPOT_UTILISATEUR = Symbol('DEPOT_UTILISATEUR');
