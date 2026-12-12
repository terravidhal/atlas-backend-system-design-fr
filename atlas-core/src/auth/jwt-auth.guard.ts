import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import type { AuthenticatedUser } from './current-user.decorator.js';
import { TokenService } from './token.service.js';
import { UsersService } from '../users/users.service.js';

interface RequestWithUser {
  headers: { authorization?: string };
  params?: { workspaceId?: string };
  user?: AuthenticatedUser;
}

// Reads `Authorization: Bearer <token>` and verifies the signature and expiry.
// On routes with a `:workspaceId`, WorkspaceAccessGuard runs next and performs
// the authoritative account + membership check in a single query, so this guard
// does not reload the user there. Every other authenticated route keeps the
// reload, so a token for a deleted account is still refused.
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly tokens: TokenService,
    private readonly users: UsersService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const token = bearerToken(request.headers.authorization);

    if (!token) {
      throw this.unauthorized();
    }

    let payload: { sub: string; email: string };

    try {
      payload = this.tokens.verifyAccessToken(token);
    } catch {
      throw this.unauthorized();
    }

    // Workspace routes authorize in one query inside WorkspaceAccessGuard.
    if (request.params?.workspaceId) {
      request.user = { id: payload.sub, email: payload.email };

      return true;
    }

    const user = await this.users.findById(payload.sub);

    if (!user) {
      throw this.unauthorized();
    }

    request.user = { id: user.id, email: user.email };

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
}

function bearerToken(header: string | undefined): string | null {
  if (typeof header !== 'string') {
    return null;
  }

  const match = /^Bearer\s+(.+)$/i.exec(header.trim());

  return match ? match[1].trim() : null;
}
