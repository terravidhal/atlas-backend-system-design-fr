// Les rôles sont volontairement peu nombreux. Un rôle décrit un ensemble de
// droits, pas une personne : « admin » peut tout administrer, « utilisateur »
// gère ses propres ressources.
export const ROLES = ['utilisateur', 'admin'] as const;

export type Role = (typeof ROLES)[number];

// La base protège déjà la valeur par une contrainte CHECK. Cette fonction sert
// aux entrées venues de l'extérieur (configuration, test) : elle évite de
// propager une chaîne quelconque dans le reste du code.
export function estRole(valeur: unknown): valeur is Role {
  return (
    typeof valeur === 'string' && (ROLES as readonly string[]).includes(valeur)
  );
}
