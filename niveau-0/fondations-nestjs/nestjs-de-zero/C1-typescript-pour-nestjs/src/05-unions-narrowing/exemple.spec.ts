import { expectTypeOf } from 'vitest';
import {
  descriptionAffichable,
  type EtatMateriel,
  type Role,
  estDoublonEmail,
  estRole,
  libelleEtat,
  normaliserEmail,
  type RequeteAuthentifiee,
  sessionDe,
} from './exemple.js';

describe('unions et narrowing', () => {
  it('reconnaît seulement les rôles connus', () => {
    expect(estRole('admin')).toBe(true);
    expect(estRole('utilisateur')).toBe(true);
    expect(estRole('superadmin')).toBe(false);
    expect(estRole(42)).toBe(false);

    const valeur: unknown = 'admin';
    if (estRole(valeur)) {
      // Ici, le compilateur sait que `valeur` est un `Role`.
      expectTypeOf(valeur).toEqualTypeOf<Role>();
    }
  });

  it('traite tous les états dans un switch exhaustif', () => {
    expect(libelleEtat('neuf')).toBe('Neuf');
    expect(libelleEtat('bon')).toBe('Bon état');
    expect(libelleEtat('use')).toBe('Usé');
    expectTypeOf(libelleEtat).parameter(0).toEqualTypeOf<EtatMateriel>();
  });

  it('reconnaît un doublon même quand l’erreur est imbriquée', () => {
    expect(
      estDoublonEmail({ code: '23505', constraint: 'utilisateur_email_key' }),
    ).toBe(true);
    expect(
      estDoublonEmail({
        driverError: {
          code: '23505',
          constraint: 'utilisateur_email_normalise_cle',
        },
      }),
    ).toBe(true);
    expect(
      estDoublonEmail({ code: '23505', constraint: 'materiel_nom_key' }),
    ).toBe(false);
  });

  it('refuse une erreur qui n’a pas la bonne forme', () => {
    expect(estDoublonEmail(null)).toBe(false);
    expect(estDoublonEmail('boom')).toBe(false);
    expect(estDoublonEmail({ code: 23505 })).toBe(false);
  });

  it('normalise un email avant de le comparer', () => {
    expect(normaliserEmail('  Camille@Exemple.TEST ')).toBe(
      'camille@exemple.test',
    );
  });

  it('transforme une session facultative en session garantie', () => {
    const requete: RequeteAuthentifiee = {
      sessionActive: {
        jeton: 'jeton',
        expireLe: new Date('2026-12-06T18:00:00.000Z'),
        utilisateur: { id: 7, role: 'admin' },
      },
    };

    expect(sessionDe(requete).utilisateur.role).toBe('admin');
    expect(() => sessionDe({})).toThrow(
      'La garde GardeSession aurait dû remplir requete.sessionActive.',
    );
  });

  it('remplace une description absente sans perdre le type', () => {
    expect(descriptionAffichable(null)).toBe('Aucune description.');
    expect(descriptionAffichable('Une perceuse.')).toBe('Une perceuse.');
    expectTypeOf(descriptionAffichable).parameter(0).toEqualTypeOf<
      string | null
    >();
  });
});
