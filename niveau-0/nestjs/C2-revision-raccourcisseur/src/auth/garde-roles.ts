import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { accesRefuse } from '../common/erreurs/acces-refuse.js';
import type { Role } from '../utilisateurs/domain/role.js';
import { ROLES_KEY } from './decorators/roles.decorator.js';
import type { RequeteAuthentifiee } from './domain/session.js';

// Une route peut demander un ou plusieurs rôles avec `@Roles('admin')`.
// Cette garde s'exécute après `GardeSession` : la session est déjà vérifiée et
// contient l'utilisateur courant. Elle ne fait que comparer le rôle.
@Injectable()
export class GardeRoles implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(contexte: ExecutionContext): boolean {
    // `getAllAndOverride` lit d'abord la méthode, puis la classe. Une règle
    // posée sur une route précise gagne donc sur une règle de contrôleur.
    const roles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      contexte.getHandler(),
      contexte.getClass(),
    ]);

    // Une route sans `@Roles` n'est pas concernée : les autres gardes ont déjà
    // fait leur travail.
    if (!roles || roles.length === 0) {
      return true;
    }

    const requete = contexte.switchToHttp().getRequest<
      RequeteAuthentifiee & { originalUrl?: string; url?: string }
    >();
    const chemin = requete.originalUrl ?? requete.url;
    const utilisateur = requete.sessionActive?.utilisateur;

    // Ce cas ne devrait pas arriver si `GardeSession` est bien branchée avant.
    // On refuse quand même, plutôt que de laisser passer par accident.
    if (!utilisateur) {
      throw accesRefuse(
        'Aucune session active pour vérifier le rôle.',
        chemin,
      );
    }

    if (!roles.includes(utilisateur.role)) {
      throw accesRefuse(
        "Ton rôle ne permet pas d'effectuer cette action.",
        chemin,
      );
    }

    return true;
  }
}
