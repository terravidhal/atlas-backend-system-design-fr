import { createHash } from 'node:crypto';
import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { LoginRateLimitConfiguration } from '../config/configuration.js';
import { MetricsRegistry } from '../observability/metrics.js';

// N1-4: bound the *rate* of login attempts, not only their concurrency.
//
// Why this exists: N1-3 bounds how many Argon2id hashes run at once. The N1-4
// measurement showed that a slow, distributed attack (10 guesses/s spread over
// 60 accounts and 20 addresses) creates almost no concurrency: 300 of 300
// guesses were admitted, 0 % refused, with at most 2 hashes in flight. A
// concurrency gate cannot see a constant low rate. This brick counts attempts
// per account and per source address over a sliding window and refuses the
// excess with 429 + Retry-After. Argon2id parameters do not change.
//
// Two rules keep the brick honest:
//   1. The check runs before the account lookup. The answer for an existing and
//      a non-existing account is therefore identical, so a 429 never reveals
//      whether an email is registered.
//   2. The counters are keyed by the *claimed* email and the source address,
//      not by a user id. Counting a non-existing email costs the same as
//      counting a real one.

const MAX_TRACKED_KEYS = 10_000;

export class LoginRateLimitedError extends HttpException {
  constructor(retryAfterSeconds: number) {
    super(
      {
        type: 'https://atlas-core.dev/problems/login-rate-limited',
        title: 'Too Many Requests',
        status: HttpStatus.TOO_MANY_REQUESTS,
        detail:
          'Too many login attempts were received. Retry after the indicated delay.',
        retryAfterSeconds,
      },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}

export interface RateLimitDecision {
  allowed: boolean;
  retryAfterSeconds: number;
}

// A sliding window log. It keeps the most recent admitted timestamps for one
// key (at most `limit` of them), removes the ones that left the window, and
// refuses when the window already holds `limit` attempts. The retry delay is
// the time until the oldest attempt leaves the window, so a client is told when
// a slot actually frees up instead of a made-up constant.
export class SlidingWindowLimiter {
  private readonly attempts = new Map<string, number[]>();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
    private readonly maxKeys: number = MAX_TRACKED_KEYS,
  ) {}

  // Read-only decision. It prunes expired attempts but does not consume a slot,
  // so two limiters (account and address) can be checked before either one is
  // charged.
  inspect(key: string, now: number): RateLimitDecision {
    const timestamps = this.prune(key, now);

    if (timestamps.length >= this.limit) {
      const waitMs = timestamps[0] + this.windowMs - now;

      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil(waitMs / 1000)),
      };
    }

    return { allowed: true, retryAfterSeconds: 0 };
  }

  // Consume one slot. Only called after every limiter allowed the attempt.
  record(key: string, now: number): void {
    const timestamps = this.attempts.get(key) ?? [];
    timestamps.push(now);

    // Re-insert so the Map order is a least-recently-used order for eviction.
    this.attempts.delete(key);
    this.attempts.set(key, timestamps);
    this.evict(now);
  }

  get size(): number {
    return this.attempts.size;
  }

  private prune(key: string, now: number): number[] {
    const timestamps = this.attempts.get(key);

    if (!timestamps) {
      return [];
    }

    const cutoff = now - this.windowMs;
    let first = 0;

    while (first < timestamps.length && timestamps[first] <= cutoff) {
      first += 1;
    }

    if (first === 0) {
      return timestamps;
    }

    const kept = timestamps.slice(first);
    this.attempts.delete(key);

    if (kept.length > 0) {
      this.attempts.set(key, kept);
    }

    return kept;
  }

  // Bound memory when many distinct emails or addresses arrive. Expired keys
  // are removed first; if the Map is still too large, the least recently active
  // key is dropped. This is a safety valve, not a security guarantee: an
  // attacker who can flood unique keys can evict another key. The address
  // limiter still applies, and the cap is documented in the design note.
  private evict(now: number): void {
    if (this.attempts.size <= this.maxKeys) {
      return;
    }

    const cutoff = now - this.windowMs;

    for (const [key, timestamps] of this.attempts) {
      const last = timestamps[timestamps.length - 1];

      if (last === undefined || last <= cutoff) {
        this.attempts.delete(key);
      }
    }

    while (this.attempts.size > this.maxKeys) {
      const oldest = this.attempts.keys().next().value as string | undefined;

      if (oldest === undefined) {
        return;
      }

      this.attempts.delete(oldest);
    }
  }
}

// Nest provider. When the limit is disabled, `check` does nothing and a
// deployment that does not want the brick pays nothing.
@Injectable()
export class LoginRateLimiter {
  private readonly account: SlidingWindowLimiter | null;
  private readonly address: SlidingWindowLimiter | null;

  constructor(
    config: ConfigService,
    // N1-5: optional so the pure unit tests can build the limiter without a
    // registry. Nest injects the real MetricsRegistry through AuthModule, which
    // already imports ObservabilityModule.
    private readonly metrics?: MetricsRegistry,
  ) {
    const protection = config.get<LoginRateLimitConfiguration>('loginRateLimit');

    if (!protection || !protection.enabled) {
      this.account = null;
      this.address = null;
      return;
    }

    const windowMs = protection.windowSeconds * 1000;
    this.account = new SlidingWindowLimiter(
      protection.maxPerAccount,
      windowMs,
    );
    this.address = new SlidingWindowLimiter(
      protection.maxPerAddress,
      windowMs,
    );
  }

  check(email: string, clientAddress: string | undefined): void {
    if (!this.account || !this.address) {
      return;
    }

    const now = Date.now();
    // Normalize before hashing: the domain treats emails case-insensitively,
    // so `Alice@x` and `alice@x` must share one bucket, not create two.
    const accountKey = createHash('sha256')
      .update(email.trim().toLowerCase())
      .digest('hex');
    const addressKey = normalizeAddress(clientAddress);

    const accountDecision = this.account.inspect(accountKey, now);
    const addressDecision = this.address.inspect(addressKey, now);

    if (!accountDecision.allowed || !addressDecision.allowed) {
      // N1-5: make the refusal visible without ever putting the email or the
      // address in a label. A refusal on both windows counts on both axes.
      if (!accountDecision.allowed) {
        this.metrics?.recordLoginRateLimited('account');
      }

      if (!addressDecision.allowed) {
        this.metrics?.recordLoginRateLimited('address');
      }

      // Both decisions are checked before recording, so a refusal does not
      // consume a slot in the other bucket. The client is told to wait for the
      // slower of the two windows to free a slot.
      throw new LoginRateLimitedError(
        Math.max(
          accountDecision.retryAfterSeconds,
          addressDecision.retryAfterSeconds,
        ),
      );
    }

    this.account.record(accountKey, now);
    this.address.record(addressKey, now);
  }
}

// Express reports IPv4 clients as `::ffff:127.0.0.1` when it listens on a
// dual-stack socket. Treat that as the plain IPv4 address so the same client
// does not get two buckets.
export function normalizeAddress(value: string | undefined): string {
  const address = value?.trim();

  if (!address) {
    return 'unknown';
  }

  return address.startsWith('::ffff:') ? address.slice('::ffff:'.length) : address;
}
