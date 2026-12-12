import type { Environment } from './environment.js';
import { validateEnvironment } from './environment.js';

// Stable application name. It does not depend on the environment; it is used by
// logs and by responses that need to identify the service.
export const APPLICATION_NAME = 'atlas-core';

export interface ApplicationConfiguration {
  name: string;
  environment: Environment;
  port: number;
}

export interface DatabaseConfiguration {
  url: string;
  logging: boolean;
  poolMax: number;
}

// SQL statement duration and pool wait, off by default.
export interface DatabaseInstrumentationConfiguration {
  enabled: boolean;
  debug: boolean;
}

// Argon2id hash duration, in-flight count and threadpool wait, off by default.
export interface HashingInstrumentationConfiguration {
  enabled: boolean;
}

export interface AuthConfiguration {
  jwtSecret: string;
  accessTokenTtlSeconds: number;
  refreshTokenTtlSeconds: number;
}

export interface PasswordConfiguration {
  memoryKib: number;
  timeCost: number;
  parallelism: number;
}

// Bounded concurrency for login hashes.
export interface LoginProtectionConfiguration {
  enabled: boolean;
  maxConcurrentHashes: number;
  maxQueuedHashes: number;
  retryAfterSeconds: number;
}

// Slow login rate limit, per account and per source address.
export interface LoginRateLimitConfiguration {
  enabled: boolean;
  windowSeconds: number;
  maxPerAccount: number;
  maxPerAddress: number;
}

// Step 1: graceful shutdown. The delay lets the load balancer observe the 503
// from /health/ready and remove the instance; the timeout bounds the wait for
// requests already in flight. See the lifecycle note.
export interface ShutdownConfiguration {
  drainDelayMs: number;
  drainTimeoutMs: number;
}

export interface Configuration {
  application: ApplicationConfiguration;
  database: DatabaseConfiguration;
  databaseInstrumentation: DatabaseInstrumentationConfiguration;
  hashingInstrumentation: HashingInstrumentationConfiguration;
  auth: AuthConfiguration;
  password: PasswordConfiguration;
  loginProtection: LoginProtectionConfiguration;
  loginRateLimit: LoginRateLimitConfiguration;
  shutdown: ShutdownConfiguration;
}

// Build the typed configuration from a plain variables object. The function is
// pure: it does not read a file itself, so tests can pass exactly what they
// want to check.
export function buildConfiguration(
  variables: Record<string, unknown> = process.env,
): Configuration {
  const valid = validateEnvironment(variables);

  return {
    application: {
      name: APPLICATION_NAME,
      environment: valid.NODE_ENV,
      port: valid.PORT,
    },
    database: {
      url: valid.DATABASE_URL,
      logging: valid.DATABASE_LOGGING,
      poolMax: valid.DB_POOL_MAX,
    },
    databaseInstrumentation: {
      enabled: valid.DB_INSTRUMENTATION,
      debug: valid.DB_INSTRUMENTATION_DEBUG,
    },
    hashingInstrumentation: {
      enabled: valid.HASH_INSTRUMENTATION,
    },
    auth: {
      jwtSecret: valid.JWT_SECRET,
      accessTokenTtlSeconds: valid.JWT_ACCESS_TTL_SECONDS,
      refreshTokenTtlSeconds: valid.JWT_REFRESH_TTL_SECONDS,
    },
    password: {
      memoryKib: valid.ARGON2_MEMORY_KIB,
      timeCost: valid.ARGON2_TIME_COST,
      parallelism: valid.ARGON2_PARALLELISM,
    },
    loginProtection: {
      enabled: valid.LOGIN_CONCURRENCY_LIMIT,
      maxConcurrentHashes: valid.LOGIN_MAX_CONCURRENT_HASHES,
      maxQueuedHashes: valid.LOGIN_MAX_QUEUED_HASHES,
      retryAfterSeconds: valid.LOGIN_RETRY_AFTER_SECONDS,
    },
    loginRateLimit: {
      enabled: valid.LOGIN_RATE_LIMIT,
      windowSeconds: valid.LOGIN_RATE_LIMIT_WINDOW_SECONDS,
      maxPerAccount: valid.LOGIN_RATE_LIMIT_MAX_PER_ACCOUNT,
      maxPerAddress: valid.LOGIN_RATE_LIMIT_MAX_PER_ADDRESS,
    },
    shutdown: {
      drainDelayMs: valid.SHUTDOWN_DRAIN_DELAY_MS,
      drainTimeoutMs: valid.SHUTDOWN_DRAIN_TIMEOUT_MS,
    },
  };
}

// Factory registered in `ConfigModule.forRoot({ load: [configuration] })`.
// `@nestjs/config` calls it after loading the `.env` files.
export const configuration = (): Configuration => buildConfiguration();
