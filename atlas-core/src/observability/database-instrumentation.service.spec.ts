import type { ConfigService } from '@nestjs/config';
import type { DataSource } from 'typeorm';
import { DatabaseInstrumentation } from './database-instrumentation.service.js';
import type { DbConnectablePool, DbQueryClient } from './db-instrumentation.js';
import { MetricsRegistry } from './metrics.js';

function buildConfig(values: Record<string, boolean>): ConfigService {
  return {
    get: (key: string, fallback?: unknown) => values[key] ?? fallback,
  } as unknown as ConfigService;
}

function buildDataSource(pool: DbConnectablePool | null): DataSource {
  return {
    driver: pool === null ? {} : { master: pool },
  } as unknown as DataSource;
}

function buildPool(client: DbQueryClient): DbConnectablePool {
  return {
    connect: (callback) => callback(null, client, () => undefined),
    totalCount: 10,
    idleCount: 9,
    waitingCount: 0,
  };
}

function connectOnce(pool: DbConnectablePool): Promise<DbQueryClient> {
  return new Promise((resolve, reject) => {
    pool.connect((error, client) => {
      if (error || client === null) {
        reject(error ?? new Error('no client'));
        return;
      }

      resolve(client);
    });
  });
}

describe('DatabaseInstrumentation', () => {
  it('does not patch the pool when the instrument is disabled', () => {
    const client: DbQueryClient = { query: () => Promise.resolve() };
    const pool = buildPool(client);
    const originalConnect = pool.connect;
    const metrics = new MetricsRegistry();

    const service = new DatabaseInstrumentation(
      buildDataSource(pool),
      metrics,
      buildConfig({ 'databaseInstrumentation.enabled': false }),
    );

    service.onApplicationBootstrap();

    expect(pool.connect).toBe(originalConnect);
    expect(metrics.render()).not.toContain('db_query_duration_seconds');
  });

  it('patches the pool, exposes metrics and restores the pool on shutdown', async () => {
    const client: DbQueryClient = { query: () => Promise.resolve('row') };
    const pool = buildPool(client);
    const originalConnect = pool.connect;
    const metrics = new MetricsRegistry();

    const service = new DatabaseInstrumentation(
      buildDataSource(pool),
      metrics,
      buildConfig({ 'databaseInstrumentation.enabled': true }),
    );

    service.onApplicationBootstrap();

    expect(pool.connect).not.toBe(originalConnect);

    const bound = await connectOnce(pool);
    await bound.query('SELECT 1');

    const text = metrics.render();
    expect(text).toContain('db_queries_total{kind="read",result="ok"} 1');
    expect(text).toContain('db_pool_total_connections 10');
    expect(text).toContain('db_pool_idle_connections 9');
    expect(text).toContain('db_pool_waiting_clients 0');

    service.onApplicationShutdown();

    expect(pool.connect).toBe(originalConnect);
    expect(metrics.render()).not.toContain('db_pool_total_connections');
  });

  it('stays inert when the driver exposes no pool', () => {
    const metrics = new MetricsRegistry();

    const service = new DatabaseInstrumentation(
      buildDataSource(null),
      metrics,
      buildConfig({ 'databaseInstrumentation.enabled': true }),
    );

    expect(() => service.onApplicationBootstrap()).not.toThrow();
    expect(metrics.render()).not.toContain('db_query_duration_seconds');
  });

  it('writes one debug line per statement without leaking parameters', async () => {
    const client: DbQueryClient = { query: () => Promise.resolve('row') };
    const pool = buildPool(client);
    const metrics = new MetricsRegistry();
    const writes: string[] = [];
    const spy = vi
      .spyOn(process.stdout, 'write')
      .mockImplementation((chunk: string | Uint8Array) => {
        writes.push(String(chunk));
        return true;
      });

    const service = new DatabaseInstrumentation(
      buildDataSource(pool),
      metrics,
      buildConfig({
        'databaseInstrumentation.enabled': true,
        'databaseInstrumentation.debug': true,
      }),
    );

    service.onApplicationBootstrap();

    const bound = await connectOnce(pool);
    await bound.query('SELECT * FROM tasks WHERE id = $1', ['secret']);

    const text = writes.join('');
    expect(text).toContain('"type":"sql"');
    expect(text).toContain('"kind":"read"');
    expect(text).not.toContain('secret');

    service.onApplicationShutdown();
    spy.mockRestore();
  });
});
