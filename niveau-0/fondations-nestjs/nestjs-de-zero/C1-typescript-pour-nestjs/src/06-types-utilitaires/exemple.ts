// Notion 6 — types utilitaires.
//
// TypeScript fournit des types qui transforment un autre type : rendre des
// champs facultatifs, en retirer, en choisir, figer une forme. Ils évitent de
// recopier une interface pour chaque variante.

import type { UtilisateurVue } from '../01-types-interfaces/exemple.js';

// Chapitre B12, src/common/serialisation/utilisateur-reponse.ts.
export interface UtilisateurReponse {
  id: number;
  email: string;
  nom: string;
  role: string;
  statut: string;
  creeLe: string;
  motDePasseHash?: string;
}

// Chapitre B12, src/utilisateurs/utilisateurs.controller.ts.
// `Partial<T>` rend tous les champs facultatifs : la fonction construit une
// réponse partielle que le constructeur complétera.
export function champsPublics(vue: UtilisateurVue): Partial<UtilisateurReponse> {
  return {
    id: vue.id,
    email: vue.email,
    nom: vue.nom,
    role: vue.role,
    statut: vue.statut,
    creeLe: vue.creeLe.toISOString(),
  };
}

// Chapitre B12, src/catalogue/domain/depot-materiel.ts.
export interface NouveauMateriel {
  proprietaireId: number;
  nom: string;
  etat: string;
  description: string | null;
}

// B12 écrit cette forme comme une interface. On peut l'exprimer avec
// `Partial` et `Pick` : seuls trois champs sont modifiables, et tous sont
// facultatifs. Le résultat est le même type.
export type ChangementsMateriel = Partial<
  Pick<NouveauMateriel, 'nom' | 'etat' | 'description'>
>;

export function fusionnerChangements(
  base: NouveauMateriel,
  changements: ChangementsMateriel,
): NouveauMateriel {
  return { ...base, ...changements };
}

// Chapitre B12, src/common/filtres/filtre-exceptions-http.ts.
// `Record<number, string>` décrit un objet dont toutes les clés sont des
// nombres et toutes les valeurs des chaînes.
export const TITRES: Record<number, string> = {
  400: 'Requête invalide',
  401: 'Authentification requise',
  403: 'Accès refusé',
  404: 'Ressource introuvable',
  500: 'Erreur interne du serveur',
  503: 'Service indisponible',
};

export function titreHttp(status: number): string {
  return TITRES[status] ?? 'Erreur HTTP';
}

// `Omit<T, K>` retire des champs. La vue publique ne doit jamais exposer le
// hash, même si la forme interne le contient.
export type VuePublique = Omit<UtilisateurReponse, 'motDePasseHash'>;

// `Pick<T, K>` garde seulement certains champs, `Readonly<T>` interdit de les
// réassigner. Pratique pour un objet de configuration ou un instantané.
export type VueLecture = Readonly<Pick<VuePublique, 'id' | 'email' | 'nom'>>;

// `ReturnType` récupère le type de retour d'une fonction. `Awaited` déballe
// une promesse : `VueChargee` vaut `UtilisateurVue`, pas `Promise<...>`.
export async function chargerVue(): Promise<UtilisateurVue> {
  return {
    id: 1,
    email: 'camille@exemple.test',
    nom: 'toi',
    role: 'utilisateur',
    statut: 'actif',
    creeLe: new Date('2026-12-06T10:00:00.000Z'),
  };
}

export type VueChargee = Awaited<ReturnType<typeof chargerVue>>;

// `Parameters` récupère les paramètres d'une fonction sous forme de tuple.
export function rechercher(filtre: { q?: string; etat?: string }): string {
  return `${filtre.q ?? ''}:${filtre.etat ?? ''}`;
}

export type ParametresRecherche = Parameters<typeof rechercher>[0];
