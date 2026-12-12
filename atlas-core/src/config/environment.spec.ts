import {
  environmentFiles,
  readEnvironment,
  validateEnvironment,
} from './environment.js';

const SECRET = 'a'.repeat(48);

function base(extra: Record<string, unknown> = {}) {
  return {
    DATABASE_URL: 'postgres://atlas:dev_only@localhost:55432/atlas',
    JWT_SECRET: SECRET,
    ...extra,
  };
}

describe('validateEnvironment', () => {
  it('parses a complete configuration', () => {
    const result = validateEnvironment({
      NODE_ENV: 'test',
      PORT: '4000',
      DATABASE_URL: 'postgres://atlas:dev_only@localhost:55432/atlas',
      DATABASE_LOGGING: 'true',
      JWT_SECRET: SECRET,
      JWT_ACCESS_TTL_SECONDS: '600',
      JWT_REFRESH_TTL_SECONDS: '86400',
      ARGON2_MEMORY_KIB: '32768',
      ARGON2_TIME_COST: '3',
      ARGON2_PARALLELISM: '2',
    });

    expect(result).toEqual({
      NODE_ENV: 'test',
      PORT: 4000,
      DATABASE_URL: 'postgres://atlas:dev_only@localhost:55432/atlas',
      DATABASE_LOGGING: true,
      DB_POOL_MAX: 20,
      DB_INSTRUMENTATION: false,
      DB_INSTRUMENTATION_DEBUG: false,
      HASH_INSTRUMENTATION: false,
      LOGIN_CONCURRENCY_LIMIT: true,
      LOGIN_MAX_CONCURRENT_HASHES: 4,
      LOGIN_MAX_QUEUED_HASHES: 4,
      LOGIN_RETRY_AFTER_SECONDS: 1,
      LOGIN_RATE_LIMIT: true,
      LOGIN_RATE_LIMIT_WINDOW_SECONDS: 60,
      LOGIN_RATE_LIMIT_MAX_PER_ACCOUNT: 3,
      LOGIN_RATE_LIMIT_MAX_PER_ADDRESS: 6,
      SHUTDOWN_DRAIN_DELAY_MS: 3000,
      SHUTDOWN_DRAIN_TIMEOUT_MS: 25000,
      JWT_SECRET: SECRET,
      JWT_ACCESS_TTL_SECONDS: 600,
      JWT_REFRESH_TTL_SECONDS: 86400,
      ARGON2_MEMORY_KIB: 32768,
      ARGON2_TIME_COST: 3,
      ARGON2_PARALLELISM: 2,
    });
  });

  it('applies development defaults', () => {
    const result = validateEnvironment(base());

    expect(result.NODE_ENV).toBe('development');
    expect(result.PORT).toBe(3000);
    expect(result.DATABASE_LOGGING).toBe(false);
    expect(result.DB_POOL_MAX).toBe(20);
    expect(result.DB_INSTRUMENTATION).toBe(false);
    expect(result.DB_INSTRUMENTATION_DEBUG).toBe(false);
    expect(result.HASH_INSTRUMENTATION).toBe(false);
    expect(result.LOGIN_CONCURRENCY_LIMIT).toBe(true);
    expect(result.LOGIN_MAX_CONCURRENT_HASHES).toBe(4);
    expect(result.LOGIN_MAX_QUEUED_HASHES).toBe(4);
    expect(result.LOGIN_RETRY_AFTER_SECONDS).toBe(1);
    expect(result.LOGIN_RATE_LIMIT).toBe(true);
    expect(result.LOGIN_RATE_LIMIT_WINDOW_SECONDS).toBe(60);
    expect(result.LOGIN_RATE_LIMIT_MAX_PER_ACCOUNT).toBe(3);
    expect(result.LOGIN_RATE_LIMIT_MAX_PER_ADDRESS).toBe(6);
    expect(result.SHUTDOWN_DRAIN_DELAY_MS).toBe(3000);
    expect(result.SHUTDOWN_DRAIN_TIMEOUT_MS).toBe(25000);
    expect(result.JWT_ACCESS_TTL_SECONDS).toBe(900);
    expect(result.JWT_REFRESH_TTL_SECONDS).toBe(2592000);
    expect(result.ARGON2_MEMORY_KIB).toBe(19456);
    expect(result.ARGON2_TIME_COST).toBe(2);
    expect(result.ARGON2_PARALLELISM).toBe(1);
  });

  it('refuses to start without DATABASE_URL', () => {
    expect(() => validateEnvironment({ JWT_SECRET: SECRET })).toThrow(
      /DATABASE_URL is required/,
    );
  });

  it('refuses to start without JWT_SECRET', () => {
    expect(() =>
      validateEnvironment({
        DATABASE_URL: 'postgres://atlas:dev_only@localhost/atlas',
      }),
    ).toThrow(/JWT_SECRET is required/);
  });

  it('refuses a short JWT_SECRET', () => {
    expect(() =>
      validateEnvironment(base({ JWT_SECRET: 'too-short' })),
    ).toThrow(/at least 32 characters/);
  });

  it('refuses a whitespace-only JWT_SECRET', () => {
    expect(() =>
      validateEnvironment(base({ JWT_SECRET: ' '.repeat(40) })),
    ).toThrow(/JWT_SECRET/);
  });

  it('refuses a malformed DATABASE_URL', () => {
    expect(() => validateEnvironment(base({ DATABASE_URL: 'not a url' }))).toThrow(
      /malformed/,
    );
  });

  it('refuses a non-postgres DATABASE_URL', () => {
    expect(() =>
      validateEnvironment(base({ DATABASE_URL: 'mysql://localhost/atlas' })),
    ).toThrow(/postgres:\/\//);
  });

  it('refuses an out-of-range PORT', () => {
    expect(() => validateEnvironment(base({ PORT: '70000' }))).toThrow(/PORT/);
  });

  it('refuses an unknown NODE_ENV', () => {
    expect(() => validateEnvironment(base({ NODE_ENV: 'staging' }))).toThrow(
      /NODE_ENV/,
    );
  });

  it('refuses an invalid DATABASE_LOGGING value', () => {
    expect(() =>
      validateEnvironment(base({ DATABASE_LOGGING: 'sometimes' })),
    ).toThrow(/DATABASE_LOGGING/);
  });

  it('parses the PostgreSQL pool size', () => {
    expect(validateEnvironment(base({ DB_POOL_MAX: '20' })).DB_POOL_MAX).toBe(
      20,
    );
  });

  it('refuses an out-of-range PostgreSQL pool size', () => {
    expect(() => validateEnvironment(base({ DB_POOL_MAX: '0' }))).toThrow(
      /DB_POOL_MAX/,
    );
    expect(() => validateEnvironment(base({ DB_POOL_MAX: '101' }))).toThrow(
      /DB_POOL_MAX/,
    );
  });

  it('parses the database instrumentation flags as booleans', () => {
    const disabled = validateEnvironment(
      base({ DB_INSTRUMENTATION: 'false', DB_INSTRUMENTATION_DEBUG: 'false' }),
    );
    expect(disabled.DB_INSTRUMENTATION).toBe(false);
    expect(disabled.DB_INSTRUMENTATION_DEBUG).toBe(false);

    const enabled = validateEnvironment(
      base({ DB_INSTRUMENTATION: 'true', DB_INSTRUMENTATION_DEBUG: 'TRUE' }),
    );
    expect(enabled.DB_INSTRUMENTATION).toBe(true);
    expect(enabled.DB_INSTRUMENTATION_DEBUG).toBe(true);
  });

  it('refuses an invalid DB_INSTRUMENTATION value', () => {
    expect(() =>
      validateEnvironment(base({ DB_INSTRUMENTATION: 'sometimes' })),
    ).toThrow(/DB_INSTRUMENTATION/);
  });

  it('parses the hashing instrumentation flag as a boolean', () => {
    expect(
      validateEnvironment(base({ HASH_INSTRUMENTATION: 'false' }))
        .HASH_INSTRUMENTATION,
    ).toBe(false);
    expect(
      validateEnvironment(base({ HASH_INSTRUMENTATION: 'TRUE' }))
        .HASH_INSTRUMENTATION,
    ).toBe(true);
  });

  it('refuses an invalid HASH_INSTRUMENTATION value', () => {
    expect(() =>
      validateEnvironment(base({ HASH_INSTRUMENTATION: 'sometimes' })),
    ).toThrow(/HASH_INSTRUMENTATION/);
  });

  it('parses the login concurrency limit', () => {
    const result = validateEnvironment(
      base({
        LOGIN_CONCURRENCY_LIMIT: 'false',
        LOGIN_MAX_CONCURRENT_HASHES: '2',
        LOGIN_MAX_QUEUED_HASHES: '0',
        LOGIN_RETRY_AFTER_SECONDS: '3',
      }),
    );

    expect(result.LOGIN_CONCURRENCY_LIMIT).toBe(false);
    expect(result.LOGIN_MAX_CONCURRENT_HASHES).toBe(2);
    expect(result.LOGIN_MAX_QUEUED_HASHES).toBe(0);
    expect(result.LOGIN_RETRY_AFTER_SECONDS).toBe(3);
  });

  it('refuses an invalid login concurrency limit', () => {
    expect(() =>
      validateEnvironment(base({ LOGIN_MAX_CONCURRENT_HASHES: '0' })),
    ).toThrow(/LOGIN_MAX_CONCURRENT_HASHES/);
    expect(() =>
      validateEnvironment(base({ LOGIN_CONCURRENCY_LIMIT: 'sometimes' })),
    ).toThrow(/LOGIN_CONCURRENCY_LIMIT/);
    expect(() =>
      validateEnvironment(base({ LOGIN_MAX_QUEUED_HASHES: '-1' })),
    ).toThrow(/LOGIN_MAX_QUEUED_HASHES/);
  });

  it('parses the slow login rate limit', () => {
    const result = validateEnvironment(
      base({
        LOGIN_RATE_LIMIT: 'false',
        LOGIN_RATE_LIMIT_WINDOW_SECONDS: '30',
        LOGIN_RATE_LIMIT_MAX_PER_ACCOUNT: '2',
        LOGIN_RATE_LIMIT_MAX_PER_ADDRESS: '8',
      }),
    );

    expect(result.LOGIN_RATE_LIMIT).toBe(false);
    expect(result.LOGIN_RATE_LIMIT_WINDOW_SECONDS).toBe(30);
    expect(result.LOGIN_RATE_LIMIT_MAX_PER_ACCOUNT).toBe(2);
    expect(result.LOGIN_RATE_LIMIT_MAX_PER_ADDRESS).toBe(8);
  });

  it('refuses an invalid slow login rate limit', () => {
    expect(() =>
      validateEnvironment(base({ LOGIN_RATE_LIMIT: 'sometimes' })),
    ).toThrow(/LOGIN_RATE_LIMIT/);
    expect(() =>
      validateEnvironment(base({ LOGIN_RATE_LIMIT_WINDOW_SECONDS: '0' })),
    ).toThrow(/LOGIN_RATE_LIMIT_WINDOW_SECONDS/);
    expect(() =>
      validateEnvironment(base({ LOGIN_RATE_LIMIT_MAX_PER_ACCOUNT: '0' })),
    ).toThrow(/LOGIN_RATE_LIMIT_MAX_PER_ACCOUNT/);
    expect(() =>
      validateEnvironment(base({ LOGIN_RATE_LIMIT_MAX_PER_ADDRESS: '-1' })),
    ).toThrow(/LOGIN_RATE_LIMIT_MAX_PER_ADDRESS/);
  });

  it('refuses an out-of-range Argon2 cost', () => {
    expect(() => validateEnvironment(base({ ARGON2_TIME_COST: '0' }))).toThrow(
      /ARGON2_TIME_COST/,
    );
  });
});

describe('readEnvironment', () => {
  it('defaults to development when the value is absent', () => {
    expect(readEnvironment('')).toBe('development');
  });

  it('accepts a known environment case-insensitively', () => {
    expect(readEnvironment('PRODUCTION')).toBe('production');
  });

  it('rejects an unknown environment', () => {
    expect(() => readEnvironment('staging')).toThrow(/Invalid NODE_ENV/);
  });
});

describe('environmentFiles', () => {
  it('returns the files in priority order for the environment', () => {
    expect(environmentFiles('test')).toEqual([
      '.env.test.local',
      '.env.test',
      '.env.local',
      '.env',
    ]);
  });

  it('reads NODE_ENV when no argument is given', () => {
    const previous = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';

    try {
      expect(environmentFiles()).toEqual([
        '.env.production.local',
        '.env.production',
        '.env.local',
        '.env',
      ]);
    } finally {
      process.env.NODE_ENV = previous;
    }
  });
});
