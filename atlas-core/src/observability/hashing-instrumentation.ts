import type {
  PasswordHashMetricsSink,
  PasswordHashOperation,
} from './metrics.js';

// N1-2a: the smallest wrapper that times each Argon2id derivation and estimates
// how long it waited for a libuv thread.
//
// Why here: N1-1 showed that a login spends only ~4.5 ms in SQL but ~30 ms of
// CPU, and that the API reaches its two-core limit when logins are pushed alone.
// The missing numbers were the hash duration itself, how many hashes run at
// once, and whether they queue for the libuv threadpool. Node's asynchronous
// `crypto.argon2` runs on that pool, whose size is `UV_THREADPOOL_SIZE`
// (default 4).
//
// libuv does not report when a queued job actually starts. This wrapper therefore
// estimates the wait honestly: it counts submitted derivations, and when more
// than `threadpoolSize` are in flight, the extra ones are treated as queued in
// submission order. When a running one finishes, the oldest queued one gets the
// slot and its wait is fixed. `durationSeconds` is total time minus that wait,
// so the two numbers add up.
//
// The wrapper is installed only when a measurement enables it. When it is off,
// PasswordHasher calls the plain functions and pays nothing.

export type PasswordHashRunner = <T>(
  operation: PasswordHashOperation,
  task: () => Promise<T>,
) => Promise<T>;

export interface HashingInstrumentOptions {
  sink: PasswordHashMetricsSink;
  threadpoolSize: number;
  // Injected in tests so the measured durations are exact.
  now?: () => bigint;
}

interface PendingDerivation {
  operation: PasswordHashOperation;
  submittedAt: bigint;
  waitSeconds: number;
  waiting: boolean;
}

export class HashingInstrument {
  private readonly sink: PasswordHashMetricsSink;
  private readonly threadpoolSize: number;
  private readonly now: () => bigint;
  private inFlight = 0;
  private readonly pending: PendingDerivation[] = [];

  constructor(options: HashingInstrumentOptions) {
    this.sink = options.sink;
    this.threadpoolSize = Math.max(1, Math.trunc(options.threadpoolSize));
    this.now = options.now ?? (() => process.hrtime.bigint());
  }

  async run<T>(
    operation: PasswordHashOperation,
    task: () => Promise<T>,
  ): Promise<T> {
    const entry: PendingDerivation = {
      operation,
      submittedAt: this.now(),
      waitSeconds: 0,
      waiting: false,
    };

    this.inFlight += 1;

    // More derivations than threads means this one cannot start yet.
    if (this.inFlight > this.threadpoolSize) {
      entry.waiting = true;
      this.pending.push(entry);
    }

    this.publish();

    let ok = false;

    try {
      const value = await task();
      ok = true;

      return value;
    } finally {
      const finishedAt = this.now();

      if (entry.waiting) {
        // It finished before this wrapper ever saw a free slot. Treat its whole
        // lifetime as a wait so the numbers stay consistent, then fall through.
        const index = this.pending.indexOf(entry);
        if (index >= 0) {
          this.pending.splice(index, 1);
        }
        entry.waiting = false;
        entry.waitSeconds = secondsBetween(entry.submittedAt, finishedAt);
      }

      this.inFlight -= 1;
      this.releaseSlots(finishedAt);
      this.publish();

      const totalSeconds = secondsBetween(entry.submittedAt, finishedAt);
      const waitSeconds = roundSeconds(
        Math.min(entry.waitSeconds, totalSeconds),
      );
      const durationSeconds = roundSeconds(
        Math.max(0, totalSeconds - waitSeconds),
      );

      this.sink.observePasswordHash({
        operation,
        durationSeconds,
        waitSeconds,
        ok,
      });
    }
  }

  private releaseSlots(at: bigint): void {
    // Active = submitted - waiting. A free thread exists while active is below
    // the pool size. At most one slot frees per completion, but the loop keeps
    // the invariant if the timestamps are injected out of order by a test.
    while (this.pending.length > 0) {
      const active = this.inFlight - this.pending.length;

      if (active >= this.threadpoolSize) {
        return;
      }

      const next = this.pending.shift();

      if (!next) {
        return;
      }

      next.waiting = false;
      next.waitSeconds = secondsBetween(next.submittedAt, at);
    }
  }

  private publish(): void {
    this.sink.setPasswordHashStats({
      inFlight: this.inFlight,
      waiting: this.pending.length,
      threadpoolSize: this.threadpoolSize,
    });
  }
}

function secondsBetween(startedAt: bigint, finishedAt: bigint): number {
  return Number(finishedAt - startedAt) / 1e9;
}

// Keep exported values readable: nanosecond arithmetic is exact, but subtracting
// two floating-point second values reintroduces noise (0.03 - 0.01).
function roundSeconds(value: number): number {
  return Number(value.toFixed(9));
}
