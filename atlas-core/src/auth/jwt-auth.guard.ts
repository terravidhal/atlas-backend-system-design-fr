import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import type { AuthenticatedUser } from './current-user.decorator.js';
import { TokenService } from './token.service.js';
import { UsersService } from '../users/users.service.js';

interface RequestWithUser {
  headers: { authorization?: string };
  user?: AuthenticatedUser;
}

// Reads `Authorization: Bearer <token>`, verifies the signature and expiry, and
// reloads the user. A token for a deleted account is refused even if its
// signature is still valid.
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

    let subject: string;

    try {
      subject = this.tokens.verifyAccessToken(token).sub;
    } catch {
      throw this.unauthorized();
    }

    const user = await this.users.findById(subject);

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
