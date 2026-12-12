import { SetMetadata } from '@nestjs/common';
import type { WorkspaceRole } from './domain/workspace.js';

// Metadata read by WorkspaceAccessGuard. A route with no roles is open to any
// member; a route with roles requires one of them.
export const WORKSPACE_ROLES_KEY = 'workspace_roles';

export const WorkspaceRoles = (...roles: WorkspaceRole[]) =>
  SetMetadata(WORKSPACE_ROLES_KEY, roles);
