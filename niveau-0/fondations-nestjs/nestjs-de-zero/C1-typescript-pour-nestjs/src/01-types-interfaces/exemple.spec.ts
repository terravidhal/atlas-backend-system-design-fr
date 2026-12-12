import { expectTypeOf } from 'vitest';
import {
  type MaterielVue,
  type NoteAvecIdentifiant,
  type UtilisateurDetail,
  type UtilisateurVue,
  versReponse,
  versVuePublique,
} from './exemple.js';

const detail: UtilisateurDetail = {
  id: 7,
  email: 'camille@exemple.test',
  nom: 'toi',
  role: 'admin',
  statut: 'actif',
  creeLe: new Date('2026-12-06T10:00:00.000Z'),
  motDePasseHash: '$argon2id$v=19$m=65536,t=3,p=4$hash',
};

describe('types et interfaces', () => {
  it('la vue publique ne contient pas le hash', () => {
    const vue: UtilisateurVue = versVuePublique(detail);

    expect(vue).toEqual({
      id: 7,
      email: 'camille@exemple.test',
      nom: 'toi',
      role: 'admin',
      statut: 'actif',
      creeLe: new Date('2026-12-06T10:00:00.000Z'),
    });
    expect('motDePasseHash' in vue).toBe(false);
  });

  it('la forme HTTP convertit la date en chaîne ISO', () => {
    const materiel: MaterielVue = {
      id: 12,
      proprietaireId: 7,
      proprietaire: { id: 7, nom: 'toi' },
      nom: 'Perceuse',
      etat: 'bon',
      description: null,
      categories: [{ id: 2, nom: 'Outillage', slug: 'outillage' }],
      creeLe: new Date('2026-12-06T10:00:00.000Z'),
    };

    const reponse = versReponse(materiel);

    expect(reponse.cree_le).toBe('2026-12-06T10:00:00.000Z');
    expect(reponse.proprietaire_id).toBe(7);
    expect(reponse.categories).toEqual([
      { id: 2, nom: 'Outillage', slug: 'outillage' },
    ]);
  });

  it('vérifie les types à la compilation', () => {
    expectTypeOf(versVuePublique).parameter(0).toEqualTypeOf<UtilisateurDetail>();
    expectTypeOf(versVuePublique).returns.toEqualTypeOf<UtilisateurVue>();
    expectTypeOf<UtilisateurDetail>().toExtend<UtilisateurVue>();
    expectTypeOf<NoteAvecIdentifiant>().toHaveProperty('titre').toBeString();
    expectTypeOf<NoteAvecIdentifiant>().toHaveProperty('creeLe').toBeString();
  });
});
