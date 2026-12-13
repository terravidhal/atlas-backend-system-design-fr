// Notion 1 — types et interfaces.
//
// Une interface décrit la forme d'un objet. Elle disparaît à la compilation :
// elle sert au compilateur et à l'éditeur, pas au client HTTP. Les extraits
// ci-dessous viennent du code réel des chapitres A4 et B12.

// Chapitre A4, src/notes/note.interface.ts.
export interface Note {
  id: number;
  titre: string;
  contenu: string;
  creeLe: string;
  modifieLe: string;
}

// Chapitre A4, src/notes/note.interface.ts.
// Une interface peut décrire seulement les champs qu'un client a le droit
// d'envoyer. Le reste (id, dates) est calculé par le serveur.
export interface DonneesNote {
  titre: string;
  contenu: string;
}

// Chapitre B12, src/utilisateurs/domain/depot-utilisateur.ts.
// Forme publique d'un utilisateur : jamais de hash de mot de passe.
export type Role = 'utilisateur' | 'admin';

export interface UtilisateurVue {
  id: number;
  email: string;
  nom: string;
  role: Role;
  statut: string;
  creeLe: Date;
}

// Chapitre B12, src/utilisateurs/domain/depot-utilisateur.ts.
// `extends` ajoute les champs de la forme publique. La vue interne contient
// le hash, mais elle ne sort jamais de l'API.
export interface UtilisateurDetail extends UtilisateurVue {
  motDePasseHash: string;
}

// Chapitre B12, src/catalogue/domain/depot-materiel.ts.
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

// Chapitre B12, src/catalogue/catalogue.controller.ts.
// La forme HTTP reste séparée de la forme du domaine : les dates deviennent
// des chaînes ISO et les noms de champs suivent le contrat public.
export interface MaterielReponse {
  id: number;
  proprietaire_id: number;
  proprietaire: ProprietaireVue;
  nom: string;
  etat: string;
  description: string | null;
  categories: CategorieVue[];
  cree_le: string;
}

// Chapitre B12, src/common/filtres/filtre-exceptions-http.ts.
// Les champs facultatifs sont marqués par `?`. Une erreur de validation peut
// ainsi porter une liste `erreurs` sans changer la forme de base.
export interface Probleme {
  type: string;
  title: string;
  status: number;
  detail: string;
  instance: string;
  erreurs?: string[];
  retry_after_secondes?: number;
}

// Chapitre B12, src/auth/auth.service.ts.
// La fonction renvoie la vue publique : le hash est explicitement écarté.
export function versVuePublique(detail: UtilisateurDetail): UtilisateurVue {
  return {
    id: detail.id,
    email: detail.email,
    nom: detail.nom,
    role: detail.role,
    statut: detail.statut,
    creeLe: detail.creeLe,
  };
}

// Chapitre B12, src/catalogue/catalogue.controller.ts.
export function versReponse(vue: MaterielVue): MaterielReponse {
  return {
    id: vue.id,
    proprietaire_id: vue.proprietaireId,
    proprietaire: vue.proprietaire,
    nom: vue.nom,
    etat: vue.etat,
    description: vue.description,
    categories: vue.categories,
    cree_le: vue.creeLe.toISOString(),
  };
}

// Une interface peut être composée sans héritage, avec une intersection.
// `NoteAvecIdentifiant` est exactement la forme de `Note`.
export type NoteAvecIdentifiant = DonneesNote & {
  id: number;
  creeLe: string;
  modifieLe: string;
};
