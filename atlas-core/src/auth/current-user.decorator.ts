import { createParamDecorator, type ExecutionContext } from '@nestjs/common';

// Filled by JwtAuthGuard after it validates the bearer token. Controllers read
// it instead of parsing headers themselves.
export interface AuthenticatedUser {
  id: string;
  email: string;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthenticatedUser => {
    const request = context.switchToHttp().getRequest<{
      user?: AuthenticatedUser;
    }>();

    return request.user as AuthenticatedUser;
  },
);
