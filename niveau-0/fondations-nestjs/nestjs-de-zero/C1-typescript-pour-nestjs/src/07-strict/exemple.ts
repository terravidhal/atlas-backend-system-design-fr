// Notion 7 — le mode strict.
//
// `strict: true` active plusieurs vérifications d'un coup. Les plus visibles
// dans NestJS sont `strictNullChecks` (null et undefined ne sont pas des
// valeurs comme les autres) et `noImplicitAny` (un paramètre sans type est une
// erreur). Les chapitres A1 à B12 utilisent déjà ce mode.

// Chapitre B12, src/utilisateurs/domain/depot-utilisateur.ts.
export interface UtilisateurStrict {
  id: number;
  email?: string;
  supprimeLe: Date | null;
}

// `strictNullChecks` oblige à traiter `null` et `undefined` explicitement.
// Ici, `??` fournit une valeur de repli lisible.
export function emailOuRepli(utilisateur: UtilisateurStrict): string {
  return utilisateur.email ?? 'email inconnu';
}

export function estSupprime(utilisateur: UtilisateurStrict): boolean {
  return utilisateur.supprimeLe !== null;
}

// `unknown` est préféré à `any` pour une valeur qui vient de l'extérieur.
// Le compilateur interdit de l'utiliser avant de l'avoir vérifiée.
// Chapitre B12, src/utilisateurs/utilisateurs.service.ts : même principe avec
// `estDoublonEmail(erreur: unknown)`.
export function lireMessage(erreur: unknown): string {
  if (erreur instanceof Error) {
    return erreur.message;
  }

  if (typeof erreur === 'string') {
    return erreur;
  }

  return 'Erreur inconnue';
}

// Un type qui peut être absent est plus honnête qu'un `!` posé au hasard.
// `sessionDe` (notion 5) transforme cette absence en erreur explicite.
export function trouverEmail(
  utilisateurs: readonly UtilisateurStrict[],
  id: number,
): string | null {
  const utilisateur = utilisateurs.find((candidat) => candidat.id === id);

  return utilisateur?.email ?? null;
}

// `strictPropertyInitialization` est désactivé dans le socle (`tsconfig.json`)
// parce que les DTO de `class-validator` sont remplis à l'exécution. On écrit
// alors `!` pour dire « ce champ sera bien là ». Exemple : B12,
// src/catalogue/dto/creer-materiel.dto.ts (`nom!: string`).
export class ExempleChampRempliPlusTard {
  nom!: string;
}
