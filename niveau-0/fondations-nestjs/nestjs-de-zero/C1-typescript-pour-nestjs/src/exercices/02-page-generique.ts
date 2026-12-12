// Exercice 2 — corrigé.
//
// Énoncé : écrire une fonction générique qui construit une page, avec le même
// calcul que `CatalogueService.listerMateriels` en B12.

import type {
  Pagination,
  ResultatPagine,
} from '../02-generiques/exemple.js';

export function pageDe<T>(
  elements: T[],
  page: number,
  taille: number,
  total: number,
): ResultatPagine<T> {
  if (page < 1) {
    throw new Error('Le numéro de page doit être au moins 1.');
  }

  if (taille < 1) {
    throw new Error('La taille de page doit être au moins 1.');
  }

  const pagination: Pagination = {
    page,
    taille,
    total,
    nombre_pages: Math.ceil(total / taille),
  };

  return { elements, pagination };
}
