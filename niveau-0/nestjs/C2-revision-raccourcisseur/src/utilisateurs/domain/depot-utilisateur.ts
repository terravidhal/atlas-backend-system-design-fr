import type { Role } from './role.js';

// Forme publique d'un utilisateur. Elle ne contient jamais le hash du mot de
// passe : le domaine ne peut donc pas le renvoyer par erreur.
export interface UtilisateurVue {
  id: number;
  email: string;
  nom: string;
  role: Role;
  statut: string;
  creeLe: Date;
}

// Vue interne, réservée au serveur. Elle contient le hash pour que la connexion
// puisse vérifier le mot de passe et pour que B4 puisse prouver que la
// sérialisation l'écarte avant l'envoi. Un client ne la voit jamais.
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

  // Utilisée par la connexion : le service a besoin du hash pour vérifier le
  // mot de passe. Cette méthode n'est jamais appelée par une route publique.
  trouverDetailParEmail(email: string): Promise<UtilisateurDetail | null>;

  trouverParId(id: number): Promise<UtilisateurDetail | null>;

  // Utilisée par la garde de session : elle a besoin de la vue publique, pas
  // du hash. Charger moins de données réduit aussi le risque de fuite.
  trouverVueParId(id: number): Promise<UtilisateurVue | null>;

  // Réservée à l'administration : lister les comptes sans jamais charger le
  // hash. La pagination évite de rapatrier toute la table d'un coup.
  lister(
    page: number,
    taille: number,
  ): Promise<{ elements: UtilisateurVue[]; total: number }>;

  creer(donnees: NouvelUtilisateur): Promise<UtilisateurVue>;
}

export const DEPOT_UTILISATEUR = Symbol('DEPOT_UTILISATEUR');
