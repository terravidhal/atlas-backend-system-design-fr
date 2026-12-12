import { HttpStatus } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { MetricsRegistry } from '../observability/metrics.js';
import {
  LoginBusyError,
  LoginHashGate,
  LoginHashLimiter,
} from './login-hash-limiter.js';

function deferred<T>(): {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (reason: unknown) => void;
} {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, resolve, reject };
}

function flush(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

describe('LoginHashGate', () => {
  it('runs at most maxConcurrent and queues up to maxWaiting', async () => {
    const gate = new LoginHashGate(2, 1, 7);
    const first = deferred<string>();
    const second = deferred<string>();
    const third = deferred<string>();

    const running = [
      gate.run(() => first.promise),
      gate.run(() => second.promise),
      gate.run(() => third.promise),
    ];

    // First two hold the slots, the third is the only one allowed to wait.
    expect(gate.inFlight).toBe(2);
    expect(gate.waiting).toBe(1);

    await expect(gate.run(async () => 'refused')).rejects.toBeInstanceOf(
      LoginBusyError,
    );

    first.resolve('a');
    second.resolve('b');
    third.resolve('c');

    await expect(Promise.all(running)).resolves.toEqual(['a', 'b', 'c']);
  });

  it('returns 429 with the configured Retry-After delay', async () => {
    const gate = new LoginHashGate(1, 0, 5);
    const blocker = deferred<string>();
    const running = gate.run(() => blocker.promise);

    try {
      await gate.run(async () => 'refused');
      throw new Error('the gate should have refused the second task');
    } catch (error) {
      expect(error).toBeInstanceOf(LoginBusyError);
      const busy = error as LoginBusyError;
      expect(busy.getStatus()).toBe(HttpStatus.TOO_MANY_REQUESTS);
      expect(busy.getResponse()).toMatchObject({
        type: 'https://atlas-core.dev/problems/login-busy',
        status: HttpStatus.TOO_MANY_REQUESTS,
        retryAfterSeconds: 5,
      });
    } finally {
      blocker.resolve('done');
      await running;
    }
  });

  it('hands a freed slot to the oldest waiter and keeps the cap', async () => {
    const gate = new LoginHashGate(1, 1, 1);
    const first = deferred<string>();
    const second = deferred<string>();

    const runningFirst = gate.run(() => first.promise);
    const queued = gate.run(() => second.promise);

    expect(gate.inFlight).toBe(1);
    expect(gate.waiting).toBe(1);

    first.resolve('first');
    await runningFirst;
    await flush();

    // The queued task now holds the only slot.
    expect(gate.inFlight).toBe(1);
    expect(gate.waiting).toBe(0);

    second.resolve('second');
    await expect(queued).resolves.toBe('second');
    expect(gate.inFlight).toBe(0);
  });

  it('releases the slot when the task fails', async () => {
    const gate = new LoginHashGate(1, 0, 1);

    await expect(
      gate.run(async () => {
        throw new Error('hash failed');
      }),
    ).rejects.toThrow('hash failed');

    expect(gate.inFlight).toBe(0);
    await expect(gate.run(async () => 'next')).resolves.toBe('next');
  });
});

describe('LoginHashLimiter busy counter', () => {
  function config(): ConfigService {
    return {
      get: () => ({
        enabled: true,
        maxConcurrentHashes: 1,
        maxQueuedHashes: 0,
        retryAfterSeconds: 1,
      }),
    } as unknown as ConfigService;
  }

  it('counts one refusal per rejected attempt and none for a normal task', async () => {
    const metrics = new MetricsRegistry();
    const limiter = new LoginHashLimiter(config(), metrics);
    const blocker = deferred<string>();

    const running = limiter.run(() => blocker.promise);

    await expect(limiter.run(async () => 'refused')).rejects.toBeInstanceOf(
      LoginBusyError,
    );
    expect(metrics.render()).toContain('login_busy_total 1');

    blocker.resolve('done');
    await running;

    await expect(limiter.run(async () => 'next')).resolves.toBe('next');
    expect(metrics.render()).toContain('login_busy_total 1');
  });
});
