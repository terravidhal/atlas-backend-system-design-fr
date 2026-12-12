import type { DbMetricsSink, DbStatementKind } from './metrics.js';

// N1-1: the smallest wrapper that times each SQL statement and each wait for a
// pool connection.
//
// Why the driver pool and not a TypeORM logger: TypeORM's `logQuery` hook runs
// *before* the statement, so it cannot measure duration, and its slow-query hook
// only sees statements above a threshold. The `pg` pool is the common point
// every statement goes through: TypeORM obtains a client from it, then calls
// `client.query`. Wrapping `pool.connect` measures the queue, and wrapping the
// obtained client's `query` measures the statement.
//
// The wrapper is installed only when a measurement enables it. When it is off,
// neither the pool nor a client is patched, so there is no per-query cost.

export interface DbQueryClient {
  query: (...args: unknown[]) => unknown;
}

export type PoolConnectCallback = (
  error: Error | null,
  client: DbQueryClient | null,
  release: (error?: Error) => void,
) => void;

export interface DbConnectablePool {
  connect: (callback: PoolConnectCallback) => unknown;
  totalCount?: number;
  idleCount?: number;
  waitingCount?: number;
}

export interface DbDebugEntry {
  type: 'sql' | 'db-pool';
  durationMs: number;
  ok: boolean;
  kind?: DbStatementKind;
  statement?: string;
}

export interface DbInstrumentationOptions {
  sink: DbMetricsSink;
  debug?: (entry: DbDebugEntry) => void;
  // Injected in tests so the measured durations are exact.
  now?: () => bigint;
}

const READ_KEYWORDS = new Set(['SELECT', 'SHOW', 'EXPLAIN', 'WITH']);
const WRITE_KEYWORDS = new Set(['INSERT', 'UPDATE', 'DELETE', 'MERGE']);

// Classify by the first keyword. The label cardinality stays bounded (three
// values), which matters for a Prometheus series. The exact statement text is
// available in the debug log when a measurement needs it.
export function classifyStatement(query: unknown): DbStatementKind {
  const text = extractStatementText(query).trimStart();
  const match = /^[A-Za-z]+/.exec(text);

  if (!match) {
    return 'other';
  }

  const keyword = match[0].toUpperCase();

  if (READ_KEYWORDS.has(keyword)) {
    return 'read';
  }

  if (WRITE_KEYWORDS.has(keyword)) {
    return 'write';
  }

  return 'other';
}

export function extractStatementText(query: unknown): string {
  if (typeof query === 'string') {
    return query;
  }

  if (
    query !== null &&
    typeof query === 'object' &&
    typeof (query as { text?: unknown }).text === 'string'
  ) {
    return (query as { text: string }).text;
  }

  return '';
}

// Patches the pool in place and returns a function that restores it. The
// restoration is used by the Nest shutdown hook; a test can call it to prove the
// wrapper is reversible.
export function instrumentPool(
  pool: DbConnectablePool,
  options: DbInstrumentationOptions,
): () => void {
  const now = options.now ?? (() => process.hrtime.bigint());
  const wrappedClients = new WeakSet<object>();
  const originalConnect = pool.connect;
  const boundConnect = originalConnect.bind(pool);

  const patchedConnect = (callback: PoolConnectCallback): unknown => {
    const startedAt = now();

    return boundConnect((error, client, release) => {
      const waitSeconds = secondsBetween(startedAt, now());
      const acquired = !error && client !== null;

      options.sink.observeDbPoolWait({
        durationSeconds: waitSeconds,
        ok: acquired,
      });
      options.debug?.({
        type: 'db-pool',
        durationMs: toMilliseconds(waitSeconds),
        ok: acquired,
      });

      if (error || client === null) {
        callback(error, client, release);
        return;
      }

      callback(null, wrapClient(client, options, now, wrappedClients), release);
    });
  };

  pool.connect = patchedConnect;

  return () => {
    pool.connect = originalConnect;
  };
}

function wrapClient(
  client: DbQueryClient,
  options: DbInstrumentationOptions,
  now: () => bigint,
  wrappedClients: WeakSet<object>,
): DbQueryClient {
  if (wrappedClients.has(client as object)) {
    return client;
  }

  const originalQuery = client.query.bind(client);

  const patchedQuery = (...args: unknown[]): unknown => {
    const kind = classifyStatement(extractStatementText(args[0]));
    const statement = options.debug
      ? summarizeStatement(extractStatementText(args[0]))
      : undefined;
    const startedAt = now();

    const record = (ok: boolean): void => {
      const durationSeconds = secondsBetween(startedAt, now());

      options.sink.observeDbQuery({ kind, durationSeconds, ok });
      options.debug?.({
        type: 'sql',
        kind,
        durationMs: toMilliseconds(durationSeconds),
        ok,
        statement,
      });
    };

    const last = args.at(-1);

    if (typeof last === 'function') {
      const callback = last as (...callbackArgs: unknown[]) => void;
      args[args.length - 1] = (error: unknown, result: unknown): void => {
        record(!error);
        callback(error, result);
      };

      try {
        return originalQuery(...args);
      } catch (error) {
        record(false);
        throw error;
      }
    }

    let result: unknown;

    try {
      result = originalQuery(...args);
    } catch (error) {
      record(false);
      throw error;
    }

    if (isPromiseLike(result)) {
      return result.then(
        (value) => {
          record(true);
          return value;
        },
        (error) => {
          record(false);
          throw error;
        },
      );
    }

    return result;
  };

  client.query = patchedQuery;
  wrappedClients.add(client as object);

  return client;
}

function isPromiseLike(value: unknown): value is PromiseLike<unknown> {
  const isObject =
    (typeof value === 'object' && value !== null) || typeof value === 'function';

  return isObject && typeof (value as { then?: unknown }).then === 'function';
}

function summarizeStatement(text: string): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, 200);
}

function secondsBetween(startedAt: bigint, finishedAt: bigint): number {
  return Number(finishedAt - startedAt) / 1e9;
}

function toMilliseconds(seconds: number): number {
  return Number((seconds * 1000).toFixed(3));
}
