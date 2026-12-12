import type {
  DbConnectablePool,
  DbDebugEntry,
  DbQueryClient,
} from './db-instrumentation.js';
import {
  classifyStatement,
  extractStatementText,
  instrumentPool,
} from './db-instrumentation.js';
import type {
  DbPoolWaitMeasurement,
  DbQueryMeasurement,
} from './metrics.js';

class FakeSink {
  readonly queries: DbQueryMeasurement[] = [];
  readonly waits: DbPoolWaitMeasurement[] = [];

  observeDbQuery(measurement: DbQueryMeasurement): void {
    this.queries.push(measurement);
  }

  observeDbPoolWait(measurement: DbPoolWaitMeasurement): void {
    this.waits.push(measurement);
  }
}

// A deterministic nanosecond clock. Each call returns the next value; once the
// list is exhausted the last value is repeated.
function clock(values: number[]): () => bigint {
  let index = 0;

  return () => {
    const value = values[Math.min(index, values.length - 1)];
    index += 1;

    return BigInt(value);
  };
}

function connectOnce(
  pool: DbConnectablePool,
): Promise<DbQueryClient> {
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

describe('classifyStatement', () => {
  it('maps reads, writes and everything else to a small label set', () => {
    expect(classifyStatement('SELECT 1')).toBe('read');
    expect(classifyStatement('  with x as (select 1) select * from x')).toBe(
      'read',
    );
    expect(classifyStatement('INSERT INTO tasks VALUES ($1)')).toBe('write');
    expect(classifyStatement('update tasks set title = $1')).toBe('write');
    expect(classifyStatement('DELETE FROM tasks')).toBe('write');
    expect(classifyStatement('BEGIN')).toBe('other');
    expect(classifyStatement(undefined)).toBe('other');
    expect(classifyStatement(42)).toBe('other');
  });

  it('reads the text of a pg query object', () => {
    expect(extractStatementText({ text: 'SELECT 1' })).toBe('SELECT 1');
    expect(extractStatementText({})).toBe('');
  });
});

describe('instrumentPool', () => {
  it('measures the pool wait and the statement duration', async () => {
    const sink = new FakeSink();
    const client: DbQueryClient = {
      query: () => Promise.resolve('row'),
    };
    const pool: DbConnectablePool = {
      connect: (callback) => callback(null, client, () => undefined),
    };

    // connect start, connect end (1 ms wait), query start, query end (2 ms).
    const restore = instrumentPool(pool, {
      sink,
      now: clock([0, 1_000_000, 1_000_000, 3_000_000]),
    });

    const bound = await connectOnce(pool);
    await bound.query('SELECT 1');

    expect(sink.waits).toEqual([{ durationSeconds: 0.001, ok: true }]);
    expect(sink.queries).toEqual([
      { kind: 'read', durationSeconds: 0.002, ok: true },
    ]);

    restore();
  });

  it('supports the callback form of client.query', async () => {
    const sink = new FakeSink();
    const client = {
      query: (
        _query: unknown,
        _values: unknown,
        callback: (error: unknown, result: unknown) => void,
      ) => {
        callback(null, 'row');
      },
    } as unknown as DbQueryClient;
    const pool: DbConnectablePool = {
      connect: (callback) => callback(null, client, () => undefined),
    };

    instrumentPool(pool, {
      sink,
      now: clock([0, 0, 0, 500_000]),
    });

    const bound = await connectOnce(pool);

    await new Promise<void>((resolve) => {
      bound.query('INSERT INTO tasks VALUES ($1)', [1], () => resolve());
    });

    expect(sink.queries).toEqual([
      { kind: 'write', durationSeconds: 0.0005, ok: true },
    ]);
  });

  it('records a failed statement and rethrows the error', async () => {
    const sink = new FakeSink();
    const failure = new Error('boom');
    const client: DbQueryClient = {
      query: () => Promise.reject(failure),
    };
    const pool: DbConnectablePool = {
      connect: (callback) => callback(null, client, () => undefined),
    };

    instrumentPool(pool, { sink, now: clock([0, 0, 0, 1_000_000]) });

    const bound = await connectOnce(pool);

    await expect(bound.query('UPDATE tasks SET title = $1', ['x'])).rejects.toBe(
      failure,
    );
    expect(sink.queries).toEqual([
      { kind: 'write', durationSeconds: 0.001, ok: false },
    ]);
  });

  it('records a failed pool acquisition', async () => {
    const sink = new FakeSink();
    const failure = new Error('pool exhausted');
    const pool: DbConnectablePool = {
      connect: (callback) => callback(failure, null, () => undefined),
    };

    instrumentPool(pool, {
      sink,
      now: clock([0, 2_000_000]),
    });

    const error = await new Promise<Error | null>((resolve) => {
      pool.connect((connectError) => resolve(connectError));
    });

    expect(error).toBe(failure);
    expect(sink.waits).toEqual([{ durationSeconds: 0.002, ok: false }]);
  });

  it('does not wrap the same client twice', async () => {
    const sink = new FakeSink();
    const client: DbQueryClient = {
      query: () => Promise.resolve('row'),
    };
    const pool: DbConnectablePool = {
      connect: (callback) => callback(null, client, () => undefined),
    };

    instrumentPool(pool, {
      sink,
      now: clock([0, 0, 0, 1_000_000, 1_000_000, 2_000_000]),
    });

    const first = await connectOnce(pool);
    await first.query('SELECT 1');
    const second = await connectOnce(pool);
    await second.query('SELECT 1');

    expect(sink.queries).toHaveLength(2);
  });

  it('writes debug entries without leaking parameters', async () => {
    const sink = new FakeSink();
    const debug: DbDebugEntry[] = [];
    const client: DbQueryClient = {
      query: () => Promise.resolve('row'),
    };
    const pool: DbConnectablePool = {
      connect: (callback) => callback(null, client, () => undefined),
    };

    instrumentPool(pool, {
      sink,
      debug: (entry) => debug.push(entry),
      now: clock([0, 1_000_000, 1_000_000, 2_000_000]),
    });

    const bound = await connectOnce(pool);
    await bound.query('SELECT *\n  FROM tasks WHERE id = $1', ['secret']);

    expect(debug).toEqual([
      { type: 'db-pool', durationMs: 1, ok: true },
      {
        type: 'sql',
        kind: 'read',
        durationMs: 1,
        ok: true,
        statement: 'SELECT * FROM tasks WHERE id = $1',
      },
    ]);
    expect(JSON.stringify(debug)).not.toContain('secret');
  });

  it('restores the original connect method', () => {
    const sink = new FakeSink();
    const original = (callback: Parameters<DbConnectablePool['connect']>[0]) =>
      callback(null, { query: () => Promise.resolve() }, () => undefined);
    const pool: DbConnectablePool = { connect: original };

    const restore = instrumentPool(pool, { sink });

    expect(pool.connect).not.toBe(original);
    restore();
    expect(pool.connect).toBe(original);
  });
});
