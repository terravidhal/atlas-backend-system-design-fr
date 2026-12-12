import 'reflect-metadata';
import { Reflector } from '@nestjs/core';
import {
  ControleurAdministration,
  type Role,
  ROLES_KEY,
  Roles,
  SanteController,
} from './exemple.js';

// Accès par nom pour éviter de référencer une méthode non liée : `oxlint`
// signale `unbound-method`, car une méthode dépend de son `this`.
function methodeDe(prototype: object, nom: string): () => void {
  return (prototype as Record<string, () => void>)[nom];
}

describe('décorateurs et métadonnées', () => {
  it('attache les rôles sur une méthode', () => {
    const roles = Reflect.getMetadata(
      ROLES_KEY,
      methodeDe(ControleurAdministration.prototype, 'lireProfil'),
    );

    expect(roles).toEqual(['admin', 'utilisateur']);
  });

  it('attache les rôles sur une classe', () => {
    const roles = Reflect.getMetadata(ROLES_KEY, ControleurAdministration);

    expect(roles).toEqual(['admin']);
  });

  it('la méthode gagne sur la classe, la classe sert de repli', () => {
    const reflector = new Reflector();

    const methode = reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      methodeDe(ControleurAdministration.prototype, 'lireProfil'),
      ControleurAdministration,
    ]);
    const repli = reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      methodeDe(ControleurAdministration.prototype, 'listerComptes'),
      ControleurAdministration,
    ]);

    expect(methode).toEqual(['admin', 'utilisateur']);
    expect(repli).toEqual(['admin']);
  });

  it('la fabrique renvoie un décorateur réutilisable', () => {
    class Exemple {
      @Roles('utilisateur')
      action(): void {}
    }

    expect(
      Reflect.getMetadata(ROLES_KEY, methodeDe(Exemple.prototype, 'action')),
    ).toEqual(['utilisateur']);
  });

  it('les contrôleurs restent des classes exécutables', () => {
    expect(new SanteController().verifier()).toEqual({ statut: 'ok' });
    expect(new ControleurAdministration().lireProfil()).toBe('profil');
    expect(new ControleurAdministration().listerComptes()).toBe('comptes');
  });
});
