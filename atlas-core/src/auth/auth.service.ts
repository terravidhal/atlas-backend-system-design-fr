import { randomUUID } from 'node:crypto';
import {
  ConflictException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { UserPrimitives } from '../users/domain/user.js';
import { normalizeEmail, User } from '../users/domain/user.js';
import { UserDomainError, UserEmailTakenError } from '../users/domain/user-errors.js';
import { UsersService } from '../users/users.service.js';
import type {
  RefreshTokenRecord,
  RefreshTokenRepository,
} from './domain/refresh-token-repository.js';
import { REFRESH_TOKEN_REPOSITORY } from './domain/refresh-token-repository.js';
import { LoginHashLimiter } from './login-hash-limiter.js';
import { LoginRateLimiter } from './login-rate-limiter.js';
import { PasswordHasher } from './password.hasher.js';
import { generateRefreshToken, hashRefreshToken } from './refresh-token.js';
import { TokenService } from './token.service.js';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
  refreshExpiresIn: number;
}

interface IssuedRefreshToken {
  record: RefreshTokenRecord;
  rawToken: string;
}

// Application service for accounts and sessions. It hashes passwords with
// Argon2id, issues short access tokens and rotates refresh tokens. A reused
// refresh token revokes its whole family: that is the signal of a stolen token.
@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly passwords: PasswordHasher,
    private readonly loginRateLimiter: LoginRateLimiter,
    private readonly loginLimiter: LoginHashLimiter,
    private readonly tokens: TokenService,
    @Inject(REFRESH_TOKEN_REPOSITORY)
    private readonly refreshTokens: RefreshTokenRepository,
  ) {}

  async register(email: string, password: string): Promise<UserPrimitives> {
    let user: User;

    try {
      user = User.create(email, await this.passwords.hash(password));
    } catch (error) {
      if (error instanceof UserDomainError) {
        throw new ConflictException({
          type: 'https://atlas-core.dev/problems/invalid-user',
          title: 'Invalid user',
          status: 400,
          detail: error.message,
        });
      }

      throw error;
    }

    try {
      await this.users.create(user);
    } catch (error) {
      if (error instanceof UserEmailTakenError) {
        throw new ConflictException({
          type: 'https://atlas-core.dev/problems/email-taken',
          title: 'Email already used',
          status: 409,
          detail: 'An account already exists with this email.',
        });
      }

      throw error;
    }

    return user.toPrimitives();
  }

  async login(
    email: string,
    password: string,
    clientAddress?: string,
  ): Promise<TokenPair> {
    // The slow rate limit runs first: it is cheap, it refuses before any
    // database read or hash, and because it keys on the claimed email it
    // answers the same for an existing and an unknown account.
    this.loginRateLimiter.check(email, clientAddress);

    // The gate wraps the whole login, not only the hash. A refused login must
    // not even read the database: otherwise a burst still pays the lookup and
    // only the hash is bounded.
    return this.loginLimiter.run(() => this.loginWithinLimit(email, password));
  }

  private async loginWithinLimit(
    email: string,
    password: string,
  ): Promise<TokenPair> {
    const user = await this.findByEmail(email);

    if (!user) {
      // Burn the same hashing cost as a real verification.
      await this.passwords.verifyAgainstDummy(password);
      throw this.invalidCredentials();
    }

    const valid = await this.passwords.verify(password, user.passwordHash);

    if (!valid) {
      throw this.invalidCredentials();
    }

    return this.issuePair(user, null);
  }

  async refresh(rawToken: string): Promise<TokenPair> {
    const record = await this.refreshTokens.findByHash(
      hashRefreshToken(rawToken),
    );

    if (!record) {
      throw this.invalidRefresh();
    }

    if (record.revokedAt) {
      // Reuse of a rotated token: assume theft and revoke the family.
      await this.refreshTokens.revokeFamily(record.familyId);
      throw this.invalidRefresh();
    }

    if (record.expiresAt.getTime() <= Date.now()) {
      throw this.invalidRefresh();
    }

    const user = await this.users.findById(record.userId);

    if (!user) {
      await this.refreshTokens.revokeFamily(record.familyId);
      throw this.invalidRefresh();
    }

    const next = this.newRefreshToken(user.id, record.familyId);
    const rotated = await this.refreshTokens.rotate(record.id, next.record);

    if (!rotated) {
      // Another request rotated the same token first: fail closed.
      await this.refreshTokens.revokeFamily(record.familyId);
      throw this.invalidRefresh();
    }

    return this.pair(user, next.rawToken);
  }

  async logout(rawToken: string): Promise<void> {
    const record = await this.refreshTokens.findByHash(
      hashRefreshToken(rawToken),
    );

    if (record) {
      await this.refreshTokens.revokeFamily(record.familyId);
    }
  }

  private async findByEmail(email: string): Promise<User | null> {
    try {
      return await this.users.findByEmail(normalizeEmail(email));
    } catch (error) {
      if (error instanceof UserDomainError) {
        return null;
      }

      throw error;
    }
  }

  private async issuePair(
    user: User,
    familyId: string | null,
  ): Promise<TokenPair> {
    const next = this.newRefreshToken(user.id, familyId);
    await this.refreshTokens.create(next.record);

    return this.pair(user, next.rawToken);
  }

  private newRefreshToken(
    userId: string,
    familyId: string | null,
  ): IssuedRefreshToken {
    const rawToken = generateRefreshToken();
    const now = new Date();

    return {
      rawToken,
      record: {
        id: randomUUID(),
        userId,
        familyId: familyId ?? randomUUID(),
        tokenHash: hashRefreshToken(rawToken),
        expiresAt: new Date(
          now.getTime() + this.tokens.refreshTokenTtlSeconds * 1000,
        ),
        revokedAt: null,
        replacedById: null,
        createdAt: now,
      },
    };
  }

  private pair(user: User, refreshToken: string): TokenPair {
    return {
      accessToken: this.tokens.signAccessToken(user),
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: this.tokens.accessTokenTtlSeconds,
      refreshExpiresIn: this.tokens.refreshTokenTtlSeconds,
    };
  }

  private invalidCredentials(): UnauthorizedException {
    return new UnauthorizedException({
      type: 'https://atlas-core.dev/problems/invalid-credentials',
      title: 'Invalid credentials',
      status: 401,
      detail: 'The email or password is incorrect.',
    });
  }

  private invalidRefresh(): UnauthorizedException {
    return new UnauthorizedException({
      type: 'https://atlas-core.dev/problems/invalid-refresh-token',
      title: 'Invalid refresh token',
      status: 401,
      detail: 'The refresh token is invalid, expired or already used.',
    });
  }
}
