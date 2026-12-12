import { expectTypeOf } from 'vitest';
import type { ResultatPagine } from '../02-generiques/exemple.js';
import { pageDe } from './02-page-generique.js';

describe('exercice 2 — page générique', () => {
  it('construit une page de chaînes', () => {
    const page = pageDe(['a', 'b'], 2, 2, 5);

    expect(page).toEqual({
      elements: ['a', 'b'],
      pagination: { page: 2, taille: 2, total: 5, nombre_pages: 3 },
    });
    expectTypeOf(page).toEqualTypeOf<ResultatPagine<string>>();
  });

  it('calcule le nombre de pages au-dessus', () => {
    expect(pageDe([], 1, 10, 11).pagination.nombre_pages).toBe(2);
    expect(pageDe([], 1, 10, 10).pagination.nombre_pages).toBe(1);
  });

  it('refuse une page ou une taille invalide', () => {
    expect(() => pageDe([], 0, 10, 0)).toThrow(
      'Le numéro de page doit être au moins 1.',
    );
    expect(() => pageDe([], 1, 0, 0)).toThrow(
      'La taille de page doit être au moins 1.',
    );
  });
});
