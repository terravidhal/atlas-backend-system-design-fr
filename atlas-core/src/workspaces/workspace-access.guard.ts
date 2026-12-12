import type { CanActivate, ExecutionContext } from '@nestjs/common';
import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AuthenticatedUser } from '../auth/current-user.decorator.js';
import type { WorkspaceMembership } from './domain/workspace-repository.js';
import type { WorkspaceRole } from './domain/workspace.js';
import { WORKSPACE_ROLES_KEY } from './workspace-roles.decorator.js';
import { WorkspacesService } from './workspaces.service.js';

interface WorkspaceRequest {
  user?: AuthenticatedUser;
  params: { workspaceId?: string };
  workspaceMembership?: WorkspaceMembership;
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// Resource-level authorization. It runs after JwtAuthGuard and turns the
// `:workspaceId` parameter into an authorization context:
//   - account gone            -> 401 (the token may still be signed);
//   - no membership           -> 404 (do not reveal that the workspace exists);
//   - membership, wrong role  -> 403 (the user knows the workspace exists).
// The account and the membership are fetched in one query: on this route the
// account reload is not a separate round trip.
@Injectable()
export class WorkspaceAccessGuard implements CanActivate {
  constructor(
    private readonly workspaces: WorkspacesService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<WorkspaceRequest>();
    const user = request.user;

    if (!user) {
      throw this.unauthorized();
    }

    const workspaceId = request.params.workspaceId;

    if (!workspaceId || !UUID_PATTERN.test(workspaceId)) {
      throw this.notFound();
    }

    const authorization = await this.workspaces.findAuthorizationContext(
      user.id,
      workspaceId,
    );

    // No row: the account behind a still-signed token no longer exists.
    if (!authorization) {
      throw this.unauthorized();
    }

    const membership = authorization.membership;

    if (!membership) {
      throw this.notFound();
    }

    // The database row is authoritative; it replaces the token claim.
    request.user = authorization.user;

    const roles = this.reflector.getAllAndOverride<WorkspaceRole[]>(
      WORKSPACE_ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (roles && roles.length > 0 && !roles.includes(membership.role)) {
      throw new ForbiddenException({
        type: 'https://atlas-core.dev/problems/insufficient-role',
        title: 'Forbidden',
        status: 403,
        detail: 'Your workspace role does not allow this action.',
      });
    }

    request.workspaceMembership = membership;

    return true;
  }

  private unauthorized(): UnauthorizedException {
    return new UnauthorizedException({
      type: 'https://atlas-core.dev/problems/unauthorized',
      title: 'Unauthorized',
      status: 401,
      detail: 'A valid bearer access token is required.',
    });
  }

  private notFound(): NotFoundException {
    return new NotFoundException({
      type: 'https://atlas-core.dev/problems/workspace-not-found',
      title: 'Workspace not found',
      status: 404,
      detail: 'No workspace exists with this id, or you are not a member.',
    });
  }
}
