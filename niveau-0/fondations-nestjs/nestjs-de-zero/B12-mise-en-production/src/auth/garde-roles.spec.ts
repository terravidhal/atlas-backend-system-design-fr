import type { ExecutionContext } from '@nestjs/common';
import { ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Role } from '../utilisateurs/domain/role.js';
import { ROLES_KEY } from './decorators/roles.decorator.js';
import type { RequeteAuthentifiee } from './domain/session.js';
import { GardeRoles } from './garde-roles.js';

const handlerSansRoles = (): void => undefined;
const handlerRolesVides = (): void => undefined;
const handlerAdmin = (): void => undefined;
const handlerUtilisateur = (): void => undefined;

// Les métadonnées sont normalement posées par `@Roles(...)`. Ici on les pose à
// la main pour tester la garde sans passer par un vrai contrôleur Nest.
Reflect.defineMetadata(ROLES_KEY, [], handlerRolesVides);
Reflect.defineMetadata(ROLES_KEY, ['admin'], handlerAdmin);
Reflect.defineMetadata(ROLES_KEY, ['utilisateur'], handlerUtilisateur);

class RoutesTest {}
class RoutesAdmin {}

Reflect.defineMetadata(ROLES_KEY, ['admin'], RoutesAdmin);

function requete(
  role: Role | null,
  chemin = '/utilisateurs',
): RequeteAuthentifiee {
  const base = {
    originalUrl: chemin,
    url: chemin,
  } as unknown as RequeteAuthentifiee;

  if (role === null) {
    return base;
  }

  base.sessionActive = {
    jeton: 'jeton',
    expireLe: new Date('2026-12-06T20:00:00Z'),
    utilisateur: {
      id: 1,
      email: 'camille@exemple.test',
      nom: 'Camille',
      role,
      statut: 'actif',
      creeLe: new Date('2026-12-06T10:00:00Z'),
    },
  };

  return base;
}

function contexte(
  role: Role | null,
  handler: () => void,
  classe: typeof RoutesTest | typeof RoutesAdmin = RoutesTest,
  chemin?: string,
): ExecutionContext {
  return {
    getHandler: () => handler,
    getClass: () => classe,
    switchToHttp: () => ({ getRequest: () => requete(role, chemin) }),
  } as unknown as ExecutionContext;
}

describe('GardeRoles', () => {
  it('laisse passer une route sans règle de rôle', () => {
    const garde = new GardeRoles(new Reflector());

    expect(garde.canActivate(contexte('utilisateur', handlerSansRoles))).toBe(
      true,
    );
  });

  it('laisse passer une règle de rôle vide', () => {
    const garde = new GardeRoles(new Reflector());

    expect(garde.canActivate(contexte('utilisateur', handlerRolesVides))).toBe(
      true,
    );
  });

  it('autorise un administrateur sur une route admin', () => {
    const garde = new GardeRoles(new Reflector());

    expect(garde.canActivate(contexte('admin', handlerAdmin))).toBe(true);
  });

  it('refuse un utilisateur ordinaire avec un 403 RFC 9457', () => {
    const garde = new GardeRoles(new Reflector());

    const erreur = (() => {
      try {
        garde.canActivate(contexte('utilisateur', handlerAdmin));
        return null;
      } catch (e: unknown) {
        return e;
      }
    })();

    expect(erreur).toBeInstanceOf(ForbiddenException);
    expect((erreur as ForbiddenException).getResponse()).toMatchObject({
      type: 'https://exemple.test/problem/acces-refuse',
      title: 'Accès refusé',
      status: 403,
      detail: "Ton rôle ne permet pas d'effectuer cette action.",
      instance: '/utilisateurs',
    });
  });

  it('refuse une route protégée sans session active', () => {
    const garde = new GardeRoles(new Reflector());

    expect(() => garde.canActivate(contexte(null, handlerAdmin))).toThrow(
      ForbiddenException,
    );
  });

  it('utilise requete.url quand originalUrl manque', () => {
    const garde = new GardeRoles(new Reflector());
    const requeteSansOriginalUrl = {
      url: '/sans-original',
      sessionActive: {
        jeton: 'jeton',
        expireLe: new Date('2026-12-06T20:00:00Z'),
        utilisateur: {
          id: 1,
          email: 'camille@exemple.test',
          nom: 'Camille',
          role: 'utilisateur',
          statut: 'actif',
          creeLe: new Date('2026-12-06T10:00:00Z'),
        },
      },
    } as unknown as RequeteAuthentifiee;
    const contexteSansOriginalUrl = {
      getHandler: () => handlerAdmin,
      getClass: () => RoutesTest,
      switchToHttp: () => ({ getRequest: () => requeteSansOriginalUrl }),
    } as unknown as ExecutionContext;

    const erreur = (() => {
      try {
        garde.canActivate(contexteSansOriginalUrl);
        return null;
      } catch (e: unknown) {
        return e;
      }
    })();

    expect((erreur as ForbiddenException).getResponse()).toMatchObject({
      instance: '/sans-original',
    });
  });

  it('lit la règle posée sur la classe quand la méthode n’en a pas', () => {
    const garde = new GardeRoles(new Reflector());

    expect(() =>
      garde.canActivate(
        contexte('utilisateur', handlerSansRoles, RoutesAdmin),
      ),
    ).toThrow(ForbiddenException);
  });

  it('privilégie la règle de la méthode sur celle de la classe', () => {
    const garde = new GardeRoles(new Reflector());

    expect(
      garde.canActivate(
        contexte('utilisateur', handlerUtilisateur, RoutesAdmin),
      ),
    ).toBe(true);
  });
});
