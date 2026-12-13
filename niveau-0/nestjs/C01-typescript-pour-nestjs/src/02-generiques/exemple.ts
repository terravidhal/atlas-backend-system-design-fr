// Notion 2 — génériques.
//
// Un générique est un type qui prend un autre type en paramètre. Il permet
// d'écrire une forme une seule fois et de la réutiliser avec `UtilisateurVue`,
// `MaterielVue`, `string`, etc., sans perdre l'information de type.

// Chapitre B12, src/catalogue/domain/resultat-pagine.ts.
export interface Pagination {
  page: number;
  taille: number;
  total: number;
  nombre_pages: number;
}

// `T` est le type des éléments. Sans générique, il faudrait une interface
// différente pour chaque liste (utilisateurs, matériels, statistiques...).
export interface ResultatPagine<T> {
  elements: T[];
  pagination: Pagination;
}

// Chapitre B12, src/common/interception/enveloppe-reponse.interceptor.ts.
// Toutes les réponses réussies partagent la même enveloppe. Le type `T` décrit
// seulement le contenu de `donnees`.
export interface EnveloppeReponse<T> {
  donnees: T;
  meta: {
    chemin: string;
    methode: string;
    horodatage: string;
  };
}

// Calcule la pagination une seule fois, pour n'importe quel type d'élément.
// Le calcul est le même que dans `CatalogueService.listerMateriels` (B12).
export function paginer<T>(
  elements: T[],
  page: number,
  taille: number,
  total: number,
): ResultatPagine<T> {
  if (taille < 1) {
    throw new Error('La taille de page doit être au moins 1.');
  }

  return {
    elements,
    pagination: {
      page,
      taille,
      total,
      nombre_pages: Math.ceil(total / taille),
    },
  };
}

// Même idée pour l'enveloppe de B4/B12 : un seul générique pour toutes les
// routes.
export function envelopper<T>(
  donnees: T,
  chemin: string,
  methode: string,
): EnveloppeReponse<T> {
  return {
    donnees,
    meta: {
      chemin,
      methode,
      horodatage: new Date().toISOString(),
    },
  };
}

// Une fonction générique peut aussi recevoir un tableau en lecture seule.
// `readonly T[]` interdit d'ajouter ou de retirer un élément.
export function premier<T>(elements: readonly T[]): T | undefined {
  return elements[0];
}

// Contrainte de générique : `T` doit posséder une propriété `id`.
// C'est la même idée que `Repository<Materiel>` de TypeORM (B2/B12), qui
// connaît le type de l'entité qu'il manipule.
export interface AvecId {
  id: number;
}

export function indexerParId<T extends AvecId>(
  elements: readonly T[],
): Map<number, T> {
  return new Map(elements.map((element) => [element.id, element]));
}
