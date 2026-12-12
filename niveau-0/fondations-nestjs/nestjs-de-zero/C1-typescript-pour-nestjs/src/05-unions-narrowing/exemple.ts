// Notion 5 — unions et narrowing.
//
// Une union dit « cette valeur peut être l'une de ces formes ». Le narrowing
// est le travail du compilateur pour deviner laquelle, branche par branche.

// Chapitre B12, src/utilisateurs/domain/role.ts.
// `as const` garde les littéraux `'utilisateur'` et `'admin'` au lieu de les
// élargir à `string`. L'index `[number]` transforme le tableau en union.
export const ROLES = ['utilisateur', 'admin'] as const;
export type Role = (typeof ROLES)[number];

// Prédicat de type : la signature `valeur is Role` apprend au compilateur que
// la valeur est un `Role` quand la fonction renvoie `true`.
export function estRole(valeur: unknown): valeur is Role {
  return (
    typeof valeur === 'string' && (ROLES as readonly string[]).includes(valeur)
  );
}

// Chapitre B12, src/catalogue/domain/depot-materiel.ts.
export const ETATS_MATERIEL = ['neuf', 'bon', 'use'] as const;
export type EtatMateriel = (typeof ETATS_MATERIEL)[number];

export const TRIS_MATERIEL = ['recent', 'nom'] as const;
export type TriMateriel = (typeof TRIS_MATERIEL)[number];

// Un `switch` exhaustif : `never` garantit que tous les cas sont traités.
// Si un état est ajouté à `ETATS_MATERIEL`, le compilateur refuse ce fichier
// tant que le nouveau cas n'est pas écrit.
export function libelleEtat(etat: EtatMateriel): string {
  switch (etat) {
    case 'neuf':
      return 'Neuf';
    case 'bon':
      return 'Bon état';
    case 'use':
      return 'Usé';
    default: {
      const jamais: never = etat;
      return jamais;
    }
  }
}

// Chapitre B12, src/utilisateurs/utilisateurs.service.ts.
// `unknown` est la bonne entrée pour une erreur venue de l'extérieur : on ne
// peut rien en faire avant de l'avoir vérifiée. Ici, on regarde sa forme.
export function estDoublonEmail(erreur: unknown): boolean {
  if (typeof erreur !== 'object' || erreur === null) {
    return false;
  }

  const brute = erreur as {
    code?: string;
    constraint?: string;
    driverError?: { code?: string; constraint?: string };
  };
  const code = brute.code ?? brute.driverError?.code;
  const contrainte = brute.constraint ?? brute.driverError?.constraint;

  return code === '23505' && contrainte?.includes('email') === true;
}

// Chapitre B12, src/utilisateurs/utilisateurs.service.ts.
export function normaliserEmail(email: string): string {
  return email.trim().toLowerCase();
}

// Chapitre B12, src/auth/domain/session.ts.
// Le champ est facultatif : il n'existe que sur une route protégée. La
// fonction `sessionDe` transforme cette possibilité en garantie explicite.
export interface SessionActive {
  jeton: string;
  expireLe: Date;
  utilisateur: { id: number; role: Role };
}

export interface RequeteAuthentifiee {
  sessionActive?: SessionActive;
}

export function sessionDe(requete: RequeteAuthentifiee): SessionActive {
  if (!requete.sessionActive) {
    throw new Error(
      'La garde GardeSession aurait dû remplir requete.sessionActive.',
    );
  }

  return requete.sessionActive;
}

// `description` peut être `null` en base. Le `??` est un narrowing explicite
// pour le rendu : on ne renvoie jamais `null` à l'interface.
export function descriptionAffichable(description: string | null): string {
  return description ?? 'Aucune description.';
}
