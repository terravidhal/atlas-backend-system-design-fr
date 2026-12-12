import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RefreshTokenEntity } from '../database/entities/refresh-token.entity.js';
import { ObservabilityModule } from '../observability/observability.module.js';
import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { REFRESH_TOKEN_REPOSITORY } from './domain/refresh-token-repository.js';
import { TypeOrmRefreshTokenRepository } from './infrastructure/typeorm-refresh-token.repository.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { LoginHashLimiter } from './login-hash-limiter.js';
import { LoginRateLimiter } from './login-rate-limiter.js';
import { PasswordHasher } from './password.hasher.js';
import { TokenService } from './token.service.js';

// Auth owns accounts, password hashing, access tokens and refresh rotation.
// Other modules import this module only to use JwtAuthGuard; they never read
// the users or refresh-token tables directly.
@Module({
  imports: [
    UsersModule,
    ObservabilityModule,
    TypeOrmModule.forFeature([RefreshTokenEntity]),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    PasswordHasher,
    LoginHashLimiter,
    LoginRateLimiter,
    TokenService,
    JwtAuthGuard,
    {
      provide: REFRESH_TOKEN_REPOSITORY,
      useClass: TypeOrmRefreshTokenRepository,
    },
  ],
  // The guard is used by other modules, so its dependencies must be visible
  // there too. TokenService and UsersModule are re-exported for that reason;
  // AuthService and PasswordHasher stay private to this module.
  exports: [JwtAuthGuard, TokenService, UsersModule],
})
export class AuthModule {}
