import { expectTypeOf } from 'vitest';
import type { UtilisateurVue } from '../01-types-interfaces/exemple.js';
import {
  type ChangementsMateriel,
  type NouveauMateriel,
  type ParametresRecherche,
  type UtilisateurReponse,
  type VueChargee,
  type VueLecture,
  type VuePublique,
  champsPublics,
  chargerVue,
  fusionnerChangements,
  rechercher,
  titreHttp,
} from './exemple.js';

const vue: UtilisateurVue = {
  id: 7,
  email: 'camille@exemple.test',
  nom: 'toi',
  role: 'admin',
  statut: 'actif',
  creeLe: new Date('2026-12-06T10:00:00.000Z'),
};

describe('types utilitaires', () => {
  it('construit une réponse partielle', () => {
    const champs = champsPublics(vue);

    expect(champs).toEqual({
      id: 7,
      email: 'camille@exemple.test',
      nom: 'toi',
      role: 'admin',
      statut: 'actif',
      creeLe: '2026-12-06T10:00:00.000Z',
    });
    expectTypeOf(champs).toEqualTypeOf<Partial<UtilisateurReponse>>();
  });

  it('fusionne seulement les changements envoyés', () => {
    const base: NouveauMateriel = {
      proprietaireId: 7,
      nom: 'Perceuse',
      etat: 'bon',
      description: 'Une perceuse.',
    };
    const changements: ChangementsMateriel = { etat: 'use' };

    const fusion = fusionnerChangements(base, changements);

    expect(fusion).toEqual({ ...base, etat: 'use' });
    expectTypeOf<ChangementsMateriel>().toEqualTypeOf<{
      nom?: string;
      etat?: string;
      description?: string | null;
    }>();
  });

  it('lit un titre par code HTTP avec un repli', () => {
    expect(titreHttp(503)).toBe('Service indisponible');
    expect(titreHttp(418)).toBe('Erreur HTTP');
  });

  it('charge une vue et déballe la promesse', async () => {
    const chargee = await chargerVue();

    expect(chargee.nom).toBe('toi');
    expectTypeOf<VueChargee>().toEqualTypeOf<UtilisateurVue>();
  });

  it('récupère les paramètres d’une fonction', () => {
    const filtre: ParametresRecherche = { q: 'scie', etat: 'bon' };

    expect(rechercher(filtre)).toBe('scie:bon');
    expect(rechercher({})).toBe(':');
    expectTypeOf<ParametresRecherche>().toEqualTypeOf<{
      q?: string;
      etat?: string;
    }>();
  });

  it('retire le hash de la vue publique', () => {
    expectTypeOf<VuePublique>().not.toHaveProperty('motDePasseHash');
    expectTypeOf<VueLecture>().toHaveProperty('id').toEqualTypeOf<number>();

    const lecture: VueLecture = { id: 1, email: 'a@b.test', nom: 'A' };
    // @ts-expect-error Une propriété `Readonly` ne peut pas être réassignée.
    lecture.nom = 'Autre';
  });
});
