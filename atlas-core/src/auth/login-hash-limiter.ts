import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { LoginProtectionConfiguration } from '../config/configuration.js';
import { MetricsRegistry } from '../observability/metrics.js';

// N1-3: bound the number of simultaneous Argon2id verifications during login.
//
// Why this exists: N1-2a measured that logins pushed alone fill the libuv
// threadpool (4 threads): 14 hashes in flight, up to 10 waiting, and a wait of
// 49-55 ms per hash. The 70/20/10 mix does not saturate, so the risk is a login
// burst, not normal traffic. This brick caps that burst instead of lowering the
// Argon2id cost.
//
// The gate admits at most `maxConcurrent` hashes and keeps at most `maxWaiting`
// more in a FIFO queue. Anything beyond that is refused at once with 429 and
// Retry-After, so the caller is told to retry instead of holding an unbounded
// queue. The Argon2id parameters do not change.

export class LoginBusyError extends HttpException {
  constructor(retryAfterSeconds: number) {
    super(
      {
        type: 'https://atlas-core.dev/problems/login-busy',
        title: 'Too Many Requests',
        status: HttpStatus.TOO_MANY_REQUESTS,
        detail:
          'Too many logins are being verified at once. Retry after the indicated delay.',
        retryAfterSeconds,
      },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}

// Pure gate, so its behaviour is tested without Nest, Argon2 or a database.
export class LoginHashGate {
  private active = 0;
  private readonly waiters: Array<() => void> = [];

  constructor(
    private readonly maxConcurrent: number,
    private readonly maxWaiting: number,
    private readonly retryAfterSeconds: number,
    // N1-5: invoked exactly when the gate refuses, so the counter cannot be
    // confused with a task error. Optional to keep the pure gate tests simple.
    private readonly onRefuse?: () => void,
  ) {}

  get inFlight(): number {
    return this.active;
  }

  get waiting(): number {
    return this.waiters.length;
  }

  async run<T>(task: () => Promise<T>): Promise<T> {
    if (this.active < this.maxConcurrent) {
      this.active += 1;
    } else if (this.waiters.length < this.maxWaiting) {
      // A released slot is handed directly to the oldest waiter, so `active`
      // does not drop while this promise is pending.
      await new Promise<void>((resolve) => {
        this.waiters.push(resolve);
      });
    } else {
      this.onRefuse?.();
      throw new LoginBusyError(this.retryAfterSeconds);
    }

    try {
      return await task();
    } finally {
      this.release();
    }
  }

  private release(): void {
    const next = this.waiters.shift();

    if (next) {
      next();
      return;
    }

    if (this.active > 0) {
      this.active -= 1;
    }
  }
}

// Nest provider. When the limit is disabled, `run` calls the task directly so a
// deployment that does not want the gate pays nothing.
@Injectable()
export class LoginHashLimiter {
  private readonly gate: LoginHashGate | null;

  constructor(
    config: ConfigService,
    // N1-5: optional so unit tests can build the limiter alone. Nest injects
    // the real registry; the gate records one refusal per rejected attempt.
    private readonly metrics?: MetricsRegistry,
  ) {
    const protection = config.get<LoginProtectionConfiguration>(
      'loginProtection',
    );

    if (!protection || !protection.enabled) {
      this.gate = null;
      return;
    }

    this.gate = new LoginHashGate(
      protection.maxConcurrentHashes,
      protection.maxQueuedHashes,
      protection.retryAfterSeconds,
      () => this.metrics?.recordLoginBusy(),
    );
  }

  run<T>(task: () => Promise<T>): Promise<T> {
    return this.gate ? this.gate.run(task) : task();
  }
}
