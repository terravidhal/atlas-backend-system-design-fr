import { HashingInstrument } from './hashing-instrumentation.js';
import type {
  PasswordHashMeasurement,
  PasswordHashStats,
} from './metrics.js';

class FakeSink {
  readonly measurements: PasswordHashMeasurement[] = [];
  readonly stats: PasswordHashStats[] = [];

  observePasswordHash(measurement: PasswordHashMeasurement): void {
    this.measurements.push(measurement);
  }

  setPasswordHashStats(stats: PasswordHashStats): void {
    this.stats.push({ ...stats });
  }

  get lastStats(): PasswordHashStats | undefined {
    return this.stats.at(-1);
  }
}

function flush(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

describe('HashingInstrument', () => {
  it('measures a hash with no wait when a thread is free', async () => {
    const sink = new FakeSink();
    let now = 0n;
    const instrument = new HashingInstrument({
      sink,
      threadpoolSize: 4,
      now: () => now,
    });

    const result = await instrument.run('verify', async () => {
      now = 20_000_000n;
      return 'derived';
    });

    expect(result).toBe('derived');
    expect(sink.measurements).toEqual([
      {
        operation: 'verify',
        durationSeconds: 0.02,
        waitSeconds: 0,
        ok: true,
      },
    ]);
    expect(sink.lastStats).toEqual({
      inFlight: 0,
      waiting: 0,
      threadpoolSize: 4,
    });
  });

  it('counts in-flight derivations and estimates the wait for a thread', async () => {
    const sink = new FakeSink();
    let now = 0n;
    const resolvers: Array<() => void> = [];
    const instrument = new HashingInstrument({
      sink,
      threadpoolSize: 2,
      now: () => now,
    });

    const start = (): Promise<void> =>
      instrument.run(
        'verify',
        () =>
          new Promise<void>((resolve) => {
            resolvers.push(resolve);
          }),
      );

    const first = start();
    const second = start();
    const third = start();

    expect(sink.lastStats).toEqual({
      inFlight: 3,
      waiting: 1,
      threadpoolSize: 2,
    });

    now = 10_000_000n;
    resolvers[0]();
    await flush();

    expect(sink.measurements[0]).toEqual({
      operation: 'verify',
      durationSeconds: 0.01,
      waitSeconds: 0,
      ok: true,
    });
    expect(sink.lastStats).toEqual({
      inFlight: 2,
      waiting: 0,
      threadpoolSize: 2,
    });

    now = 15_000_000n;
    resolvers[1]();
    await flush();

    now = 30_000_000n;
    resolvers[2]();
    await flush();

    expect(await Promise.all([first, second, third])).toEqual([
      undefined,
      undefined,
      undefined,
    ]);
    expect(sink.measurements[1]).toEqual({
      operation: 'verify',
      durationSeconds: 0.015,
      waitSeconds: 0,
      ok: true,
    });
    // The third one started at 0, got a thread at 10 ms, finished at 30 ms.
    expect(sink.measurements[2]).toEqual({
      operation: 'verify',
      durationSeconds: 0.02,
      waitSeconds: 0.01,
      ok: true,
    });
  });

  it('records a failed derivation and rethrows the error', async () => {
    const sink = new FakeSink();
    let now = 0n;
    const failure = new Error('boom');
    const instrument = new HashingInstrument({
      sink,
      threadpoolSize: 4,
      now: () => now,
    });

    await expect(
      instrument.run('hash', async () => {
        now = 5_000_000n;
        throw failure;
      }),
    ).rejects.toBe(failure);

    expect(sink.measurements).toEqual([
      {
        operation: 'hash',
        durationSeconds: 0.005,
        waitSeconds: 0,
        ok: false,
      },
    ]);
  });

  it('treats a threadpool size below one as one', async () => {
    const sink = new FakeSink();
    const instrument = new HashingInstrument({
      sink,
      threadpoolSize: 0,
      now: () => 0n,
    });

    await instrument.run('verify', async () => 'done');

    expect(sink.lastStats?.threadpoolSize).toBe(1);
  });
});
