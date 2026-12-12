import type { ConfigService } from '@nestjs/config';
import {
  HashingInstrumentation,
  readThreadpoolSize,
} from './hashing-instrumentation.service.js';
import { MetricsRegistry } from './metrics.js';

function buildConfig(values: Record<string, boolean>): ConfigService {
  return {
    get: (key: string, fallback?: unknown) => values[key] ?? fallback,
  } as unknown as ConfigService;
}

describe('readThreadpoolSize', () => {
  it('uses the configured value when it is a positive integer', () => {
    expect(readThreadpoolSize('8')).toBe(8);
  });

  it('falls back to the Node default of four', () => {
    expect(readThreadpoolSize('')).toBe(4);
    expect(readThreadpoolSize(undefined)).toBe(
      Number.parseInt(process.env.UV_THREADPOOL_SIZE ?? '', 10) || 4,
    );
  });

  it('refuses zero, negative and non-numeric values', () => {
    expect(readThreadpoolSize('0')).toBe(4);
    expect(readThreadpoolSize('-2')).toBe(4);
    expect(readThreadpoolSize('many')).toBe(4);
  });
});

describe('HashingInstrumentation', () => {
  it('does not expose a runner when the instrument is disabled', () => {
    const metrics = new MetricsRegistry();
    const service = new HashingInstrumentation(
      metrics,
      buildConfig({ 'hashingInstrumentation.enabled': false }),
    );

    service.onApplicationBootstrap();

    expect(service.runner).toBeNull();
    expect(metrics.render()).not.toContain('password_hash');
  });

  it('exposes a runner and the hashing metrics when enabled', async () => {
    const metrics = new MetricsRegistry();
    const service = new HashingInstrumentation(
      metrics,
      buildConfig({ 'hashingInstrumentation.enabled': true }),
    );

    service.onApplicationBootstrap();

    const runner = service.runner;
    expect(runner).not.toBeNull();

    await runner?.('hash', async () => 'derived');

    const text = metrics.render();
    expect(text).toContain(
      'password_hash_operations_total{operation="hash",result="ok"} 1',
    );
    expect(text).toContain('password_hash_duration_seconds_count{operation="hash"} 1');
    expect(text).toContain('# TYPE password_hash_in_flight gauge');
    expect(text).toContain('password_hash_threadpool_size ');
  });

  it('stops rendering the hashing metrics on shutdown', () => {
    const metrics = new MetricsRegistry();
    const service = new HashingInstrumentation(
      metrics,
      buildConfig({ 'hashingInstrumentation.enabled': true }),
    );

    service.onApplicationBootstrap();
    expect(metrics.render()).toContain('password_hash_threadpool_size');

    service.onApplicationShutdown();

    expect(service.runner).toBeNull();
    expect(metrics.render()).not.toContain('password_hash');
  });
});
