import {
  environmentFiles,
  readEnvironment,
  validateEnvironment,
} from './environment.js';

const SECRET = 'a'.repeat(48);

function base(extra: Record<string, unknown> = {}) {
  return {
    DATABASE_URL: 'postgres://atlas:fixture@localhost:55432/atlas',
    JWT_SECRET: SECRET,
    ...extra,
  };
}

describe('validateEnvironment', () => {
  it('parses a complete configuration', () => {
    const result = validateEnvironment({
      NODE_ENV: 'test',
      PORT: '4000',
      DATABASE_URL: 'postgres://atlas:fixture@localhost:55432/atlas',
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
      DATABASE_URL: 'postgres://atlas:fixture@localhost:55432/atlas',
      DATABASE_LOGGING: true,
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
        DATABASE_URL: 'postgres://atlas:fixture@localhost/atlas',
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
