import { expectTypeOf } from 'vitest';
import type { Role } from '../05-unions-narrowing/exemple.js';
import {
  Roles,
  rolesDeClasse,
  rolesDeMethode,
} from './03-roles-metadonnees.js';

@Roles('admin')
class ControleurTest {
  @Roles('utilisateur')
  lister(): void {}

  aucuneRegle(): void {}
}

describe('exercice 3 — rôles et métadonnées', () => {
  it('lit la règle d’une méthode', () => {
    expect(rolesDeMethode(ControleurTest.prototype, 'lister')).toEqual([
      'utilisateur',
    ]);
    expectTypeOf(rolesDeMethode).returns.toEqualTypeOf<Role[]>();
  });

  it('lit la règle d’une classe', () => {
    expect(rolesDeClasse(ControleurTest)).toEqual(['admin']);
  });

  it('renvoie un tableau vide quand aucune règle n’existe', () => {
    expect(rolesDeMethode(ControleurTest.prototype, 'aucuneRegle')).toEqual([]);
    expect(rolesDeMethode(ControleurTest.prototype, 'inexistante')).toEqual([]);
  });
});
