import { expectTypeOf } from 'vitest';
import {
  type EnveloppeReponse,
  type ResultatPagine,
  envelopper,
  indexerParId,
  paginer,
  premier,
} from './exemple.js';

describe('génériques', () => {
  it('pagine des nombres sans perdre le type', () => {
    const page: ResultatPagine<number> = paginer([1, 2, 3], 1, 2, 5);

    expect(page.pagination).toEqual({
      page: 1,
      taille: 2,
      total: 5,
      nombre_pages: 3,
    });
    expect(page.elements).toEqual([1, 2, 3]);
    expectTypeOf(page.elements).toEqualTypeOf<number[]>();
  });

  it('pagine des objets métier', () => {
    const page = paginer([{ id: 1, nom: 'Scie' }], 2, 10, 11);

    expect(page.pagination.nombre_pages).toBe(2);
    expectTypeOf(page.elements).toEqualTypeOf<{ id: number; nom: string }[]>();
  });

  it('refuse une taille de page nulle', () => {
    expect(() => paginer([], 1, 0, 0)).toThrow(
      'La taille de page doit être au moins 1.',
    );
  });

  it('enveloppe une valeur et garde son type', () => {
    const enveloppe = envelopper({ statut: 'ok' }, '/sante', 'GET');

    expect(enveloppe.donnees).toEqual({ statut: 'ok' });
    expect(enveloppe.meta.chemin).toBe('/sante');
    expect(enveloppe.meta.methode).toBe('GET');
    expect(enveloppe.meta.horodatage).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
    );
    expectTypeOf(enveloppe).toEqualTypeOf<
      EnveloppeReponse<{ statut: string }>
    >();
  });

  it('lit le premier élément sans dépasser', () => {
    expect(premier([10, 20])).toBe(10);
    expect(premier([])).toBeUndefined();
    expectTypeOf(premier([10, 20])).toEqualTypeOf<number | undefined>();
  });

  it('indexe par identifiant avec une contrainte', () => {
    const index = indexerParId([
      { id: 1, nom: 'Scie' },
      { id: 2, nom: 'Marteau' },
    ]);

    expect(index.get(2)?.nom).toBe('Marteau');
    expect(index.get(3)).toBeUndefined();
  });
});
