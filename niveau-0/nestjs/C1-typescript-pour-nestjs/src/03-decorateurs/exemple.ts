// Notion 3 — décorateurs et métadonnées.
//
// Un décorateur est une fonction exécutée à la définition de la classe. Il ne
// modifie pas la logique métier : il attache une information (une métadonnée)
// que Nest relit ensuite. C'est exactement ce que fait `@Roles` en B10/B12.

import 'reflect-metadata';
import { Controller, Get, SetMetadata } from '@nestjs/common';

// Chapitre B12, src/utilisateurs/domain/role.ts.
export const ROLES = ['utilisateur', 'admin'] as const;
export type Role = (typeof ROLES)[number];

// Chapitre B12, src/auth/decorators/roles.decorator.ts.
// La clé est un simple texte stable. La garde et le décorateur doivent utiliser
// la même clé, sinon la règle n'est jamais retrouvée.
export const ROLES_KEY = 'roles';

// Une fabrique de décorateur : `@Roles('admin')` appelle d'abord `Roles`, qui
// renvoie le décorateur chargé d'écrire la métadonnée sur la méthode ou la
// classe.
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

// Exemple de contrôleur du chapitre A1 : les décorateurs `@Controller` et
// `@Get` sont lus par Nest pour construire la table des routes.
@Controller('sante')
export class SanteController {
  @Get()
  verifier(): { statut: string } {
    return { statut: 'ok' };
  }
}

// Exemple du chapitre B12 : la règle de rôle vit sur la route, pas dans le
// corps de la méthode.
@Roles('admin')
export class ControleurAdministration {
  @Roles('admin', 'utilisateur')
  lireProfil(): string {
    return 'profil';
  }

  listerComptes(): string {
    return 'comptes';
  }
}
