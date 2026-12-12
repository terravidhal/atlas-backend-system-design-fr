import { SetMetadata } from '@nestjs/common';
import type { Role } from '../../utilisateurs/domain/role.js';

// Clé utilisée par la garde pour relire la règle posée sur une route.
export const ROLES_KEY = 'roles';

// Un décorateur ne fait pas le contrôle : il attache une métadonnée à la route.
// La garde lit cette métadonnée et décide. Séparer les deux permet de tester la
// règle sans monter une application HTTP complète.
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
