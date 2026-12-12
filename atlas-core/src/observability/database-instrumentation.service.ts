import type {
  OnApplicationBootstrap,
  OnApplicationShutdown,
} from '@nestjs/common';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import type { DbConnectablePool, DbDebugEntry } from './db-instrumentation.js';
import { instrumentPool } from './db-instrumentation.js';
import { MetricsRegistry } from './metrics.js';

// Wires the N1-1 instrument. It is deliberately off by default: with
// `DB_INSTRUMENTATION=false`, the pool is not patched at all. A measurement
// turns it on and then reads `/metrics` (or the debug log).
//
// The `pg` pool lives on the driver (`driver.master`). It is resolved through a
// small structural interface so a non-PostgreSQL driver, or a driver that
// changes its internals, simply disables the instrument instead of crashing.
@Injectable()
export class DatabaseInstrumentation
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private restore: (() => void) | null = null;

  constructor(
    private readonly dataSource: DataSource,
    private readonly metrics: MetricsRegistry,
    private readonly config: ConfigService,
  ) {}

  onApplicationBootstrap(): void {
    if (!this.config.get<boolean>('databaseInstrumentation.enabled', false)) {
      return;
    }

    const pool = resolvePool(this.dataSource);

    if (!pool) {
      return;
    }

    this.metrics.enableDatabaseInstrumentation();
    this.metrics.setDatabasePoolStatsProvider(() => ({
      total: pool.totalCount ?? 0,
      idle: pool.idleCount ?? 0,
      waiting: pool.waitingCount ?? 0,
    }));

    const debug = this.config.get<boolean>(
      'databaseInstrumentation.debug',
      false,
    )
      ? (entry: DbDebugEntry): void => this.write(entry)
      : undefined;

    this.restore = instrumentPool(pool, { sink: this.metrics, debug });
  }

  onApplicationShutdown(): void {
    this.restore?.();
    this.restore = null;
    this.metrics.setDatabasePoolStatsProvider(null);
  }

  private write(entry: DbDebugEntry): void {
    process.stdout.write(
      `${JSON.stringify({
        timestamp: new Date().toISOString(),
        level: 'debug',
        type: entry.type,
        kind: entry.kind ?? null,
        durationMs: entry.durationMs,
        ok: entry.ok,
        statement: entry.statement ?? null,
      })}\n`,
    );
  }
}

function resolvePool(dataSource: DataSource): DbConnectablePool | null {
  const driver = dataSource.driver as { master?: unknown } | undefined;
  const pool = driver?.master;

  if (pool === null || pool === undefined) {
    return null;
  }

  if (typeof (pool as { connect?: unknown }).connect !== 'function') {
    return null;
  }

  return pool as DbConnectablePool;
}
