import { expectTypeOf } from 'vitest';
import type { MaterielVue } from '../01-types-interfaces/exemple.js';
import type { EtatMateriel } from '../05-unions-narrowing/exemple.js';
import { compterParEtat, estEtatMateriel } from './01-compter-par-etat.js';

function materiel(id: number, etat: string): MaterielVue {
  return {
    id,
    proprietaireId: 1,
    proprietaire: { id: 1, nom: 'toi' },
    nom: `Matériel ${id}`,
    etat,
    description: null,
    categories: [],
    creeLe: new Date('2026-12-06T10:00:00.000Z'),
  };
}

describe('exercice 1 — compter par état', () => {
  it('compte chaque état connu', () => {
    const total = compterParEtat([
      materiel(1, 'neuf'),
      materiel(2, 'bon'),
      materiel(3, 'bon'),
      materiel(4, 'use'),
    ]);

    expect(total).toEqual({ neuf: 1, bon: 2, use: 1 });
    expectTypeOf(total).toEqualTypeOf<Record<EtatMateriel, number>>();
  });

  it('ignore un état inconnu au lieu de planter', () => {
    const total = compterParEtat([materiel(1, 'casse'), materiel(2, 'neuf')]);

    expect(total).toEqual({ neuf: 1, bon: 0, use: 0 });
    expect(estEtatMateriel('casse')).toBe(false);
    expect(estEtatMateriel('bon')).toBe(true);
  });
});
