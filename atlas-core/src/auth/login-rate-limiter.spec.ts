import { HttpStatus } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { MetricsRegistry } from '../observability/metrics.js';
import {
  LoginRateLimitedError,
  LoginRateLimiter,
  normalizeAddress,
  SlidingWindowLimiter,
} from './login-rate-limiter.js';

function config(overrides: Record<string, unknown> = {}): ConfigService {
  return {
    get: () => ({
      enabled: true,
      windowSeconds: 60,
      maxPerAccount: 3,
      maxPerAddress: 6,
      ...overrides,
    }),
  } as unknown as ConfigService;
}

describe('SlidingWindowLimiter', () => {
  it('admits the limit, refuses the next attempt and says when a slot frees', () => {
    const limiter = new SlidingWindowLimiter(3, 60_000);
    const start = 1_000_000;

    expect(limiter.inspect('alice', start).allowed).toBe(true);
    limiter.record('alice', start);

    expect(limiter.inspect('alice', start + 1_000).allowed).toBe(true);
    limiter.record('alice', start + 1_000);

    expect(limiter.inspect('alice', start + 2_000).allowed).toBe(true);
    limiter.record('alice', start + 2_000);

    const refused = limiter.inspect('alice', start + 3_000);
    expect(refused.allowed).toBe(false);
    // The oldest attempt leaves the window 57 s after this check.
    expect(refused.retryAfterSeconds).toBe(57);
  });

  it('slides the window instead of resetting it on a fixed boundary', () => {
    const limiter = new SlidingWindowLimiter(1, 60_000);
    const start = 1_000_000;

    limiter.record('bob', start);
    expect(limiter.inspect('bob', start + 30_000).allowed).toBe(false);
    expect(limiter.inspect('bob', start + 59_999).allowed).toBe(false);
    expect(limiter.inspect('bob', start + 60_000).allowed).toBe(true);
  });

  it('keeps separate counters for separate keys', () => {
    const limiter = new SlidingWindowLimiter(1, 60_000);

    limiter.record('a', 1_000);
    expect(limiter.inspect('a', 1_001).allowed).toBe(false);
    expect(limiter.inspect('b', 1_001).allowed).toBe(true);
  });

  it('never reports a retry delay below one second', () => {
    const limiter = new SlidingWindowLimiter(1, 1_000);

    limiter.record('c', 1_000);
    expect(limiter.inspect('c', 1_001).retryAfterSeconds).toBe(1);
  });
});

describe('LoginRateLimiter', () => {
  it('refuses the fourth login attempt on one account with 429', () => {
    const limiter = new LoginRateLimiter(config({ maxPerAddress: 1000 }));

    limiter.check('alice@example.test', '127.0.0.1');
    limiter.check('alice@example.test', '127.0.0.1');
    limiter.check('alice@example.test', '127.0.0.1');

    try {
      limiter.check('alice@example.test', '127.0.0.1');
      throw new Error('the limiter should have refused the fourth attempt');
    } catch (error) {
      expect(error).toBeInstanceOf(LoginRateLimitedError);
      const refused = error as LoginRateLimitedError;
      expect(refused.getStatus()).toBe(HttpStatus.TOO_MANY_REQUESTS);
      expect(refused.getResponse()).toMatchObject({
        type: 'https://atlas-core.dev/problems/login-rate-limited',
        title: 'Too Many Requests',
        status: HttpStatus.TOO_MANY_REQUESTS,
        retryAfterSeconds: expect.any(Number),
      });
    }
  });

  it('does not leak the claimed email in the refusal body', () => {
    const limiter = new LoginRateLimiter(config({ maxPerAccount: 1 }));

    limiter.check('secret@example.test', '127.0.0.1');

    try {
      limiter.check('secret@example.test', '127.0.0.1');
    } catch (error) {
      const body = JSON.stringify(
        (error as LoginRateLimitedError).getResponse(),
      );
      expect(body).not.toContain('secret@example.test');
      expect(body).not.toContain('secret');
    }
  });

  it('counts an existing and an unknown account the same way', () => {
    const limiter = new LoginRateLimiter(config({ maxPerAccount: 1 }));

    limiter.check('known@example.test', '127.0.0.1');
    limiter.check('unknown@example.test', '127.0.0.1');

    // The second attempt on each claimed email is refused, whether or not the
    // email exists. The limiter never looks the account up.
    for (const email of ['known@example.test', 'unknown@example.test']) {
      expect(() => limiter.check(email, '127.0.0.1')).toThrow(
        LoginRateLimitedError,
      );
    }
  });

  it('treats email case variants as the same account', () => {
    const limiter = new LoginRateLimiter(config({ maxPerAccount: 1 }));

    limiter.check('Alice@Example.test', '127.0.0.1');

    expect(() => limiter.check('alice@example.test', '127.0.0.1')).toThrow(
      LoginRateLimitedError,
    );
  });

  it('bounds each source address independently', () => {
    const limiter = new LoginRateLimiter(
      config({ maxPerAccount: 1000, maxPerAddress: 2 }),
    );

    limiter.check('a@example.test', '127.0.0.2');
    limiter.check('b@example.test', '127.0.0.2');

    expect(() => limiter.check('c@example.test', '127.0.0.2')).toThrow(
      LoginRateLimitedError,
    );
    expect(() => limiter.check('d@example.test', '127.0.0.3')).not.toThrow();
  });

  it('does not consume the address slot when the account is refused', () => {
    const limiter = new LoginRateLimiter(
      config({ maxPerAccount: 1, maxPerAddress: 2 }),
    );

    limiter.check('a@example.test', '127.0.0.2');
    expect(() => limiter.check('a@example.test', '127.0.0.2')).toThrow(
      LoginRateLimitedError,
    );

    // If the refused attempt had consumed an address slot, this second account
    // from the same address would already be at the limit.
    expect(() => limiter.check('b@example.test', '127.0.0.2')).not.toThrow();
  });

  it('records account-axis refusals without leaking the email', () => {
    const metrics = new MetricsRegistry();
    const limiter = new LoginRateLimiter(
      config({ maxPerAddress: 1000 }),
      metrics,
    );

    limiter.check('alice@example.test', '127.0.0.1');
    limiter.check('alice@example.test', '127.0.0.1');
    limiter.check('alice@example.test', '127.0.0.1');
    expect(() => limiter.check('alice@example.test', '127.0.0.1')).toThrow(
      LoginRateLimitedError,
    );

    const text = metrics.render();
    expect(text).toContain('login_rate_limited_total{axis="account"} 1');
    expect(text).toContain('login_rate_limited_total{axis="address"} 0');
    expect(text).not.toContain('alice@example.test');
  });

  it('records address-axis refusals without leaking the address', () => {
    const metrics = new MetricsRegistry();
    const limiter = new LoginRateLimiter(
      config({ maxPerAccount: 1000, maxPerAddress: 2 }),
      metrics,
    );

    limiter.check('a@example.test', '127.0.0.2');
    limiter.check('b@example.test', '127.0.0.2');
    expect(() => limiter.check('c@example.test', '127.0.0.2')).toThrow(
      LoginRateLimitedError,
    );

    const text = metrics.render();
    expect(text).toContain('login_rate_limited_total{axis="account"} 0');
    expect(text).toContain('login_rate_limited_total{axis="address"} 1');
    expect(text).not.toContain('127.0.0.2');
  });

  it('does nothing when the limit is disabled', () => {
    const limiter = new LoginRateLimiter(config({ enabled: false }));

    for (let index = 0; index < 100; index += 1) {
      expect(() =>
        limiter.check('same@example.test', '127.0.0.1'),
      ).not.toThrow();
    }
  });

  it('uses the same refusal for a known and an unknown account', () => {
    const known = new LoginRateLimiter(config({ maxPerAccount: 1 }));
    const unknown = new LoginRateLimiter(config({ maxPerAccount: 1 }));

    known.check('known@example.test', '127.0.0.1');
    unknown.check('unknown@example.test', '127.0.0.1');

    const knownError = catchRefusal(known, 'known@example.test');
    const unknownError = catchRefusal(unknown, 'unknown@example.test');

    const knownBody = knownError.getResponse() as Record<string, unknown>;
    const unknownBody = unknownError.getResponse() as Record<string, unknown>;

    expect(knownBody.type).toBe(unknownBody.type);
    expect(knownBody.title).toBe(unknownBody.title);
    expect(knownBody.detail).toBe(unknownBody.detail);
  });
});

describe('normalizeAddress', () => {
  it('strips the IPv4-mapped IPv6 prefix', () => {
    expect(normalizeAddress('::ffff:127.0.0.1')).toBe('127.0.0.1');
  });

  it('falls back to a single unknown bucket', () => {
    expect(normalizeAddress(undefined)).toBe('unknown');
    expect(normalizeAddress('')).toBe('unknown');
  });
});

function catchRefusal(
  limiter: LoginRateLimiter,
  email: string,
): LoginRateLimitedError {
  try {
    limiter.check(email, '127.0.0.1');
  } catch (error) {
    if (error instanceof LoginRateLimitedError) {
      return error;
    }

    throw error;
  }

  throw new Error('the limiter should have refused the attempt');
}
