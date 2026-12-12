import 'reflect-metadata';
import { plainToInstance, Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsString,
  Max,
  Min,
  MinLength,
  validateSync,
} from 'class-validator';

// The only environments this service accepts. A typo in NODE_ENV must stop the
// process instead of producing a half-configured application.
export const ENVIRONMENTS = ['development', 'test', 'production'] as const;

export type Environment = (typeof ENVIRONMENTS)[number];

export function isEnvironment(value: unknown): value is Environment {
  return (
    typeof value === 'string' &&
    (ENVIRONMENTS as readonly string[]).includes(value)
  );
}

// NODE_ENV is absent on many developer machines. Default to `development`,
// never `production`: a missing variable must not enable production settings.
export function readEnvironment(
  value: string | undefined = process.env.NODE_ENV,
): Environment {
  const raw = value?.trim().toLowerCase();

  if (!raw) {
    return 'development';
  }

  if (!isEnvironment(raw)) {
    throw new Error(
      `Invalid NODE_ENV: "${value}". Accepted values: ${ENVIRONMENTS.join(
        ', ',
      )}.`,
    );
  }

  return raw;
}

export function environmentFiles(
  environment: Environment = readEnvironment(),
): string[] {
  return [
    `.env.${environment}.local`,
    `.env.${environment}`,
    '.env.local',
    '.env',
  ];
}

export function isProduction(): boolean {
  return readEnvironment() === 'production';
}

// Environment files carry strings. A boolean variable must accept "true" and
// "false" and refuse anything else, otherwise a typo would silently disable an
// instrument that a measurement relies on.
function toBoolean(value: unknown): unknown {
  if (typeof value === 'boolean') {
    return value;
  }

  if (typeof value === 'string') {
    const text = value.trim().toLowerCase();

    if (text === 'true') {
      return true;
    }

    if (text === 'false') {
      return false;
    }
  }

  return value;
}

// The validation schema. Each property describes one expected variable: type,
// allowed value and a readable message.
export class EnvironmentVariables {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsIn(ENVIRONMENTS, {
    message: `NODE_ENV must be one of ${ENVIRONMENTS.join(', ')}.`,
  })
  NODE_ENV: Environment = 'development';

  @Type(() => Number)
  @IsInt({ message: 'PORT must be an integer.' })
  @Min(1, { message: 'PORT must be greater than or equal to 1.' })
  @Max(65535, { message: 'PORT must be less than or equal to 65535.' })
  PORT = 3000;

  @IsString({ message: 'DATABASE_URL must be a string.' })
  @IsNotEmpty({
    message:
      'DATABASE_URL is required. Copy .env.example to .env and adapt the value.',
  })
  DATABASE_URL!: string;

  @Transform(({ value }: { value: unknown }) => toBoolean(value))
  @IsBoolean({ message: 'DATABASE_LOGGING must be true or false.' })
  DATABASE_LOGGING = false;

  // PostgreSQL pool size, per process. The 500 VU pool re-test (knee500-pool20)
  // showed that 10 connections saturated at ~467 req/s and pushed the p95 to
  // 291 ms, while 20 connections brought it back to 47 ms. Keep the measured
  // value; reproduce the old control with DB_POOL_MAX=10.
  @Type(() => Number)
  @IsInt({ message: 'DB_POOL_MAX must be an integer.' })
  @Min(1, { message: 'DB_POOL_MAX must be at least 1.' })
  @Max(100, { message: 'DB_POOL_MAX must be at most 100.' })
  DB_POOL_MAX = 20;

  // N1-1 instrument. It is off by default: when it is off, the application does
  // not patch the pool and does not time any SQL statement, so a normal
  // deployment pays nothing for it. A measurement turns it on explicitly.
  @Transform(({ value }: { value: unknown }) => toBoolean(value))
  @IsBoolean({ message: 'DB_INSTRUMENTATION must be true or false.' })
  DB_INSTRUMENTATION = false;

  // Per-statement debug lines. Only useful while a measurement runs, so it is a
  // separate flag and stays off unless the instrumentation is on.
  @Transform(({ value }: { value: unknown }) => toBoolean(value))
  @IsBoolean({ message: 'DB_INSTRUMENTATION_DEBUG must be true or false.' })
  DB_INSTRUMENTATION_DEBUG = false;

  // N1-2a instrument. Off by default: when it is off, PasswordHasher calls the
  // plain Argon2id functions and no hash metric is recorded or rendered.
  @Transform(({ value }: { value: unknown }) => toBoolean(value))
  @IsBoolean({ message: 'HASH_INSTRUMENTATION must be true or false.' })
  HASH_INSTRUMENTATION = false;

  // N1-3: bound simultaneous login hashes. On by default because the login
  // burst measured in N1-2a fills the whole libuv threadpool. The cap equals
  // the default threadpool size (4) and the queue is small (4), so excess
  // logins get an immediate 429 with Retry-After instead of an unbounded wait.
  @Transform(({ value }: { value: unknown }) => toBoolean(value))
  @IsBoolean({ message: 'LOGIN_CONCURRENCY_LIMIT must be true or false.' })
  LOGIN_CONCURRENCY_LIMIT = true;

  @Type(() => Number)
  @IsInt({ message: 'LOGIN_MAX_CONCURRENT_HASHES must be an integer.' })
  @Min(1, { message: 'LOGIN_MAX_CONCURRENT_HASHES must be at least 1.' })
  @Max(64, { message: 'LOGIN_MAX_CONCURRENT_HASHES must be at most 64.' })
  LOGIN_MAX_CONCURRENT_HASHES = 4;

  @Type(() => Number)
  @IsInt({ message: 'LOGIN_MAX_QUEUED_HASHES must be an integer.' })
  @Min(0, { message: 'LOGIN_MAX_QUEUED_HASHES must be at least 0.' })
  @Max(1024, { message: 'LOGIN_MAX_QUEUED_HASHES must be at most 1024.' })
  LOGIN_MAX_QUEUED_HASHES = 4;

  @Type(() => Number)
  @IsInt({ message: 'LOGIN_RETRY_AFTER_SECONDS must be an integer.' })
  @Min(1, { message: 'LOGIN_RETRY_AFTER_SECONDS must be at least 1.' })
  @Max(60, { message: 'LOGIN_RETRY_AFTER_SECONDS must be at most 60.' })
  LOGIN_RETRY_AFTER_SECONDS = 1;

  // N1-4: bound the rate of login attempts, not only their concurrency. A slow
  // attack spread over many accounts and addresses stays below the concurrency
  // gate; these counters catch it. The check runs before the account lookup, so
  // an unknown email gets the same 429 as a known one. Argon2id does not change.
  @Transform(({ value }: { value: unknown }) => toBoolean(value))
  @IsBoolean({ message: 'LOGIN_RATE_LIMIT must be true or false.' })
  LOGIN_RATE_LIMIT = true;

  @Type(() => Number)
  @IsInt({ message: 'LOGIN_RATE_LIMIT_WINDOW_SECONDS must be an integer.' })
  @Min(1, { message: 'LOGIN_RATE_LIMIT_WINDOW_SECONDS must be at least 1.' })
  @Max(3600, { message: 'LOGIN_RATE_LIMIT_WINDOW_SECONDS must be at most 3600.' })
  LOGIN_RATE_LIMIT_WINDOW_SECONDS = 60;

  @Type(() => Number)
  @IsInt({ message: 'LOGIN_RATE_LIMIT_MAX_PER_ACCOUNT must be an integer.' })
  @Min(1, { message: 'LOGIN_RATE_LIMIT_MAX_PER_ACCOUNT must be at least 1.' })
  @Max(100000, {
    message: 'LOGIN_RATE_LIMIT_MAX_PER_ACCOUNT must be at most 100000.',
  })
  LOGIN_RATE_LIMIT_MAX_PER_ACCOUNT = 3;

  @Type(() => Number)
  @IsInt({ message: 'LOGIN_RATE_LIMIT_MAX_PER_ADDRESS must be an integer.' })
  @Min(1, { message: 'LOGIN_RATE_LIMIT_MAX_PER_ADDRESS must be at least 1.' })
  @Max(100000, {
    message: 'LOGIN_RATE_LIMIT_MAX_PER_ADDRESS must be at most 100000.',
  })
  LOGIN_RATE_LIMIT_MAX_PER_ADDRESS = 6;

  // Step 1: after SIGTERM, readiness flips to 503 and the process waits this
  // long before it stops accepting traffic. The load balancer polls readiness
  // and needs the delay to remove the instance. Default 3 s covers a 1 s poll.
  @Type(() => Number)
  @IsInt({ message: 'SHUTDOWN_DRAIN_DELAY_MS must be an integer.' })
  @Min(0, { message: 'SHUTDOWN_DRAIN_DELAY_MS must be at least 0.' })
  @Max(60000, { message: 'SHUTDOWN_DRAIN_DELAY_MS must be at most 60000.' })
  SHUTDOWN_DRAIN_DELAY_MS = 3000;

  // Step 1: maximum time to wait for requests already in flight after the
  // delay. A request still running at the end is reported, then closed anyway.
  @Type(() => Number)
  @IsInt({ message: 'SHUTDOWN_DRAIN_TIMEOUT_MS must be an integer.' })
  @Min(0, { message: 'SHUTDOWN_DRAIN_TIMEOUT_MS must be at least 0.' })
  @Max(300000, { message: 'SHUTDOWN_DRAIN_TIMEOUT_MS must be at most 300000.' })
  SHUTDOWN_DRAIN_TIMEOUT_MS = 25000;

  // Secret used to sign HS256 access tokens. It is required and must be long
  // enough: a short or absent secret would make every token forgeable. The
  // value never appears in a log or an error message.
  @IsString({ message: 'JWT_SECRET must be a string.' })
  @IsNotEmpty({
    message:
      'JWT_SECRET is required. Copy .env.example to .env and set a random value of at least 32 characters.',
  })
  @MinLength(32, {
    message: 'JWT_SECRET must be at least 32 characters long.',
  })
  JWT_SECRET!: string;

  @Type(() => Number)
  @IsInt({ message: 'JWT_ACCESS_TTL_SECONDS must be an integer.' })
  @Min(60, { message: 'JWT_ACCESS_TTL_SECONDS must be at least 60.' })
  @Max(86400, { message: 'JWT_ACCESS_TTL_SECONDS must be at most 86400.' })
  JWT_ACCESS_TTL_SECONDS = 900;

  @Type(() => Number)
  @IsInt({ message: 'JWT_REFRESH_TTL_SECONDS must be an integer.' })
  @Min(3600, { message: 'JWT_REFRESH_TTL_SECONDS must be at least 3600.' })
  @Max(31536000, {
    message: 'JWT_REFRESH_TTL_SECONDS must be at most 31536000.',
  })
  JWT_REFRESH_TTL_SECONDS = 2592000;

  // Argon2id cost. Defaults follow the OWASP minimum: 19 MiB of memory, two
  // passes, one lane. They are configurable so the cost can be measured.
  @Type(() => Number)
  @IsInt({ message: 'ARGON2_MEMORY_KIB must be an integer.' })
  @Min(8192, { message: 'ARGON2_MEMORY_KIB must be at least 8192.' })
  @Max(1048576, { message: 'ARGON2_MEMORY_KIB must be at most 1048576.' })
  ARGON2_MEMORY_KIB = 19456;

  @Type(() => Number)
  @IsInt({ message: 'ARGON2_TIME_COST must be an integer.' })
  @Min(1, { message: 'ARGON2_TIME_COST must be at least 1.' })
  @Max(10, { message: 'ARGON2_TIME_COST must be at most 10.' })
  ARGON2_TIME_COST = 2;

  @Type(() => Number)
  @IsInt({ message: 'ARGON2_PARALLELISM must be an integer.' })
  @Min(1, { message: 'ARGON2_PARALLELISM must be at least 1.' })
  @Max(8, { message: 'ARGON2_PARALLELISM must be at most 8.' })
  ARGON2_PARALLELISM = 1;
}

export interface ValidatedEnvironment {
  NODE_ENV: Environment;
  PORT: number;
  DATABASE_URL: string;
  DATABASE_LOGGING: boolean;
  DB_POOL_MAX: number;
  DB_INSTRUMENTATION: boolean;
  DB_INSTRUMENTATION_DEBUG: boolean;
  HASH_INSTRUMENTATION: boolean;
  LOGIN_CONCURRENCY_LIMIT: boolean;
  LOGIN_MAX_CONCURRENT_HASHES: number;
  LOGIN_MAX_QUEUED_HASHES: number;
  LOGIN_RETRY_AFTER_SECONDS: number;
  LOGIN_RATE_LIMIT: boolean;
  LOGIN_RATE_LIMIT_WINDOW_SECONDS: number;
  LOGIN_RATE_LIMIT_MAX_PER_ACCOUNT: number;
  LOGIN_RATE_LIMIT_MAX_PER_ADDRESS: number;
  SHUTDOWN_DRAIN_DELAY_MS: number;
  SHUTDOWN_DRAIN_TIMEOUT_MS: number;
  JWT_SECRET: string;
  JWT_ACCESS_TTL_SECONDS: number;
  JWT_REFRESH_TTL_SECONDS: number;
  ARGON2_MEMORY_KIB: number;
  ARGON2_TIME_COST: number;
  ARGON2_PARALLELISM: number;
}

// Used by `ConfigModule.forRoot({ validate })`. It receives the variables read
// from `.env` files and `process.env`, applies defaults, then throws if a value
// is missing or invalid. Throwing here prevents Nest from starting.
export function validateEnvironment(
  config: Record<string, unknown>,
): ValidatedEnvironment {
  const values = {
    NODE_ENV: config.NODE_ENV ?? 'development',
    PORT: config.PORT ?? 3000,
    DATABASE_URL: config.DATABASE_URL,
    DATABASE_LOGGING: config.DATABASE_LOGGING ?? false,
    DB_POOL_MAX: config.DB_POOL_MAX ?? 20,
    DB_INSTRUMENTATION: config.DB_INSTRUMENTATION ?? false,
    DB_INSTRUMENTATION_DEBUG: config.DB_INSTRUMENTATION_DEBUG ?? false,
    HASH_INSTRUMENTATION: config.HASH_INSTRUMENTATION ?? false,
    LOGIN_CONCURRENCY_LIMIT: config.LOGIN_CONCURRENCY_LIMIT ?? true,
    LOGIN_MAX_CONCURRENT_HASHES: config.LOGIN_MAX_CONCURRENT_HASHES ?? 4,
    LOGIN_MAX_QUEUED_HASHES: config.LOGIN_MAX_QUEUED_HASHES ?? 4,
    LOGIN_RETRY_AFTER_SECONDS: config.LOGIN_RETRY_AFTER_SECONDS ?? 1,
    LOGIN_RATE_LIMIT: config.LOGIN_RATE_LIMIT ?? true,
    LOGIN_RATE_LIMIT_WINDOW_SECONDS:
      config.LOGIN_RATE_LIMIT_WINDOW_SECONDS ?? 60,
    LOGIN_RATE_LIMIT_MAX_PER_ACCOUNT:
      config.LOGIN_RATE_LIMIT_MAX_PER_ACCOUNT ?? 3,
    LOGIN_RATE_LIMIT_MAX_PER_ADDRESS:
      config.LOGIN_RATE_LIMIT_MAX_PER_ADDRESS ?? 6,
    SHUTDOWN_DRAIN_DELAY_MS: config.SHUTDOWN_DRAIN_DELAY_MS ?? 3000,
    SHUTDOWN_DRAIN_TIMEOUT_MS: config.SHUTDOWN_DRAIN_TIMEOUT_MS ?? 25000,
    JWT_SECRET: config.JWT_SECRET,
    JWT_ACCESS_TTL_SECONDS: config.JWT_ACCESS_TTL_SECONDS ?? 900,
    JWT_REFRESH_TTL_SECONDS: config.JWT_REFRESH_TTL_SECONDS ?? 2592000,
    ARGON2_MEMORY_KIB: config.ARGON2_MEMORY_KIB ?? 19456,
    ARGON2_TIME_COST: config.ARGON2_TIME_COST ?? 2,
    ARGON2_PARALLELISM: config.ARGON2_PARALLELISM ?? 1,
  };

  const instance = plainToInstance(EnvironmentVariables, values, {
    enableImplicitConversion: true,
  });

  const errors = validateSync(instance, {
    whitelist: true,
    forbidUnknownValues: true,
  });

  if (errors.length > 0) {
    const messages = errors.flatMap((error) =>
      Object.values(error.constraints ?? {}),
    );

    throw new Error(`Invalid configuration: ${messages.join(' ')}`);
  }

  const url = instance.DATABASE_URL.trim();
  const jwtSecret = instance.JWT_SECRET.trim();

  if (jwtSecret.length < 32) {
    throw new Error(
      'Invalid configuration: JWT_SECRET must be at least 32 characters long.',
    );
  }

  if (!url) {
    throw new Error(
      'Invalid configuration: DATABASE_URL is required. Copy .env.example to .env and adapt the value.',
    );
  }

  let address: URL;

  try {
    address = new URL(url);
  } catch {
    throw new Error(
      'Invalid configuration: DATABASE_URL is malformed. Example: postgres://atlas:dev_only@localhost:5432/atlas',
    );
  }

  if (address.protocol !== 'postgres:' && address.protocol !== 'postgresql:') {
    throw new Error(
      'Invalid configuration: DATABASE_URL must start with postgres:// or postgresql://.',
    );
  }

  return {
    NODE_ENV: instance.NODE_ENV,
    PORT: instance.PORT,
    DATABASE_URL: url,
    DATABASE_LOGGING: instance.DATABASE_LOGGING,
    DB_POOL_MAX: instance.DB_POOL_MAX,
    DB_INSTRUMENTATION: instance.DB_INSTRUMENTATION,
    DB_INSTRUMENTATION_DEBUG: instance.DB_INSTRUMENTATION_DEBUG,
    HASH_INSTRUMENTATION: instance.HASH_INSTRUMENTATION,
    LOGIN_CONCURRENCY_LIMIT: instance.LOGIN_CONCURRENCY_LIMIT,
    LOGIN_MAX_CONCURRENT_HASHES: instance.LOGIN_MAX_CONCURRENT_HASHES,
    LOGIN_MAX_QUEUED_HASHES: instance.LOGIN_MAX_QUEUED_HASHES,
    LOGIN_RETRY_AFTER_SECONDS: instance.LOGIN_RETRY_AFTER_SECONDS,
    LOGIN_RATE_LIMIT: instance.LOGIN_RATE_LIMIT,
    LOGIN_RATE_LIMIT_WINDOW_SECONDS: instance.LOGIN_RATE_LIMIT_WINDOW_SECONDS,
    LOGIN_RATE_LIMIT_MAX_PER_ACCOUNT:
      instance.LOGIN_RATE_LIMIT_MAX_PER_ACCOUNT,
    LOGIN_RATE_LIMIT_MAX_PER_ADDRESS:
      instance.LOGIN_RATE_LIMIT_MAX_PER_ADDRESS,
    SHUTDOWN_DRAIN_DELAY_MS: instance.SHUTDOWN_DRAIN_DELAY_MS,
    SHUTDOWN_DRAIN_TIMEOUT_MS: instance.SHUTDOWN_DRAIN_TIMEOUT_MS,
    JWT_SECRET: jwtSecret,
    JWT_ACCESS_TTL_SECONDS: instance.JWT_ACCESS_TTL_SECONDS,
    JWT_REFRESH_TTL_SECONDS: instance.JWT_REFRESH_TTL_SECONDS,
    ARGON2_MEMORY_KIB: instance.ARGON2_MEMORY_KIB,
    ARGON2_TIME_COST: instance.ARGON2_TIME_COST,
    ARGON2_PARALLELISM: instance.ARGON2_PARALLELISM,
  };
}
