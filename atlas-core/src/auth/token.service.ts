import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AccessTokenPayload } from './jwt.js';
import { signAccessToken, verifyAccessToken } from './jwt.js';

// Wraps the pure JWT helpers with the validated secret and TTL. Nothing else in
// the application reads `auth.jwtSecret`.
@Injectable()
export class TokenService {
  private readonly secret: string;
  private readonly accessTtlSeconds: number;
  private readonly refreshTtlSeconds: number;

  constructor(config: ConfigService) {
    this.secret = config.getOrThrow<string>('auth.jwtSecret');
    this.accessTtlSeconds = config.getOrThrow<number>(
      'auth.accessTokenTtlSeconds',
    );
    this.refreshTtlSeconds = config.getOrThrow<number>(
      'auth.refreshTokenTtlSeconds',
    );
  }

  signAccessToken(user: { id: string; email: string }): string {
    return signAccessToken(this.secret, this.accessTtlSeconds, {
      sub: user.id,
      email: user.email,
    });
  }

  verifyAccessToken(token: string): AccessTokenPayload {
    return verifyAccessToken(this.secret, token);
  }

  get accessTokenTtlSeconds(): number {
    return this.accessTtlSeconds;
  }

  get refreshTokenTtlSeconds(): number {
    return this.refreshTtlSeconds;
  }
}
