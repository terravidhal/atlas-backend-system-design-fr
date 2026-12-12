import { Injectable } from '@nestjs/common';

// A small in-process metrics registry. It exposes what a baseline needs:
// request count, request latency (histogram), in-flight requests, process
// CPU/RSS, and — when explicitly enabled — SQL statement duration and
// PostgreSQL pool wait. The format is the Prometheus text exposition format, so
// a Prometheus server can scrape `/metrics` without a collector in the application.
//
// No external client library is used on purpose. The exposition format is
// small and stable, and this keeps the runtime free of another dependency
// before a measurement proves one is needed.

// Buckets in seconds. They cover a fast in-memory route (< 5 ms) up to a
// saturated database query (> 5 s), which is the range this first baseline
// explores.
export const HTTP_DURATION_BUCKETS = [
  0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10,
];

// SQL statements are faster than HTTP responses: a read on an indexed table is
// often under 1 ms. The low buckets make those statements visible instead of
// collapsing them into the first HTTP bucket.
export const DB_QUERY_DURATION_BUCKETS = [
  0.0005, 0.001, 0.0025, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5,
];

// Waiting for a free pool connection should be much shorter than a query. These
// buckets separate "no wait" from "the pool is saturated".
export const DB_POOL_WAIT_DURATION_BUCKETS = [
  0.0001, 0.0005, 0.001, 0.0025, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1,
];

// An Argon2id derivation on the OWASP baseline takes tens of milliseconds on a
// shared machine de labo. These buckets separate a fast machine from a saturated threadpool.
export const PASSWORD_HASH_DURATION_BUCKETS = [
  0.001, 0.0025, 0.005, 0.01, 0.015, 0.02, 0.025, 0.03, 0.035, 0.04, 0.05,
  0.06, 0.075, 0.1, 0.15, 0.2, 0.5, 1, 2.5,
];

// Waiting for a free libuv thread is much shorter than the hash itself when the
// pool is not saturated. Low buckets make that difference visible, and the
// 75-250 ms range keeps a saturated queue readable.
export const PASSWORD_HASH_WAIT_DURATION_BUCKETS = [
  0.0001, 0.0005, 0.001, 0.0025, 0.005, 0.01, 0.025, 0.05, 0.075, 0.1, 0.15,
  0.2, 0.25, 0.5, 1, 2.5, 5,
];

export type DbStatementKind = 'read' | 'write' | 'other';

export type PasswordHashOperation = 'hash' | 'verify';

// N1-5: the slow rate limit can refuse on two independent windows. The axis is
// the only label: never the email and never the source address, so the series
// count stays fixed no matter how many clients try to log in.
export type LoginRateLimitAxis = 'account' | 'address';

export interface PasswordHashMeasurement {
  operation: PasswordHashOperation;
  // Time spent computing the hash, excluding the wait for a thread.
  durationSeconds: number;
  // Estimated time spent waiting for a free libuv thread.
  waitSeconds: number;
  ok: boolean;
}

export interface PasswordHashStats {
  inFlight: number;
  waiting: number;
  threadpoolSize: number;
}

// The contract the hashing wrapper depends on. MetricsRegistry implements it; a
// test can implement it with a small array collector.
export interface PasswordHashMetricsSink {
  observePasswordHash(measurement: PasswordHashMeasurement): void;
  setPasswordHashStats(stats: PasswordHashStats): void;
}

export interface DbQueryMeasurement {
  kind: DbStatementKind;
  durationSeconds: number;
  ok: boolean;
}

export interface DbPoolWaitMeasurement {
  durationSeconds: number;
  ok: boolean;
}

export interface DbPoolStats {
  total: number;
  idle: number;
  waiting: number;
}

// The contract the pool wrapper depends on. MetricsRegistry implements it; a
// test can implement it with a small array collector.
export interface DbMetricsSink {
  observeDbQuery(measurement: DbQueryMeasurement): void;
  observeDbPoolWait(measurement: DbPoolWaitMeasurement): void;
}

export interface HttpMeasurement {
  method: string;
  route: string;
  status: number;
  durationSeconds: number;
}

interface DurationSeries {
  buckets: number[];
  sum: number;
  count: number;
}

const PREFIX = 'http_request_duration_seconds';

@Injectable()
export class MetricsRegistry implements DbMetricsSink {
  private readonly requests = new Map<string, number>();
  private readonly durations = new Map<string, DurationSeries>();
  private inFlight = 0;
  private businessInFlightProvider: (() => number) | null = null;

  // N1-1. These stay empty when the instrument is off, and `render()` does not
  // print them. A normal deployment therefore pays neither the wrapper cost nor
  // the exposition cost.
  private databaseInstrumentation = false;
  private readonly dbQueries = new Map<string, number>();
  private readonly dbQueryDurations = new Map<string, DurationSeries>();
  private readonly dbPoolConnects = new Map<string, number>();
  private readonly dbPoolWaitDurations = new Map<string, DurationSeries>();
  private dbPoolStatsProvider: (() => DbPoolStats) | null = null;

  // N1-5. Refusals are the signal the slow attack and the burst produce, so
  // these counters are always recorded and always rendered. They are cheap (two
  // integers) and they make the per-axis rate an alert instead of a guess made
  // from the client side. The labels are fixed: `axis` for the rate limit and
  // none for the concurrency gate, so no email or address ever becomes a series.
  private readonly loginRateLimited = new Map<LoginRateLimitAxis, number>([
    ['account', 0],
    ['address', 0],
  ]);
  private loginBusy = 0;

  // N1-2a. Same rule as the SQL instrument: nothing is recorded or rendered
  // until a measurement enables it, so a normal deployment pays nothing.
  private passwordHashingInstrumentation = false;
  private readonly passwordHashOperations = new Map<string, number>();
  private readonly passwordHashDurations = new Map<string, DurationSeries>();
  private readonly passwordHashWaits = new Map<string, DurationSeries>();
  private passwordHashStats: PasswordHashStats = {
    inFlight: 0,
    waiting: 0,
    threadpoolSize: 4,
  };

  beginRequest(): void {
    this.inFlight += 1;
  }

  endRequest(): void {
    if (this.inFlight > 0) {
      this.inFlight -= 1;
    }
  }

  observeHttpRequest(measurement: HttpMeasurement): void {
    const countKey = labels({
      method: measurement.method,
      route: measurement.route,
      status: String(measurement.status),
    });
    this.requests.set(countKey, (this.requests.get(countKey) ?? 0) + 1);

    const seriesKey = labels({
      method: measurement.method,
      route: measurement.route,
    });
    this.observeDuration(
      this.durations,
      seriesKey,
      HTTP_DURATION_BUCKETS,
      measurement.durationSeconds,
    );
  }

  enableDatabaseInstrumentation(): void {
    this.databaseInstrumentation = true;
  }

  setDatabasePoolStatsProvider(provider: (() => DbPoolStats) | null): void {
    this.dbPoolStatsProvider = provider;
  }

  // Step 1: the lifecycle counter excludes health probes and /metrics. The
  // generic `http_requests_in_flight` includes the scrape that is reading it,
  // so the kill script uses this business-only gauge instead.
  setBusinessInFlightProvider(provider: (() => number) | null): void {
    this.businessInFlightProvider = provider;
  }

  observeDbQuery(measurement: DbQueryMeasurement): void {
    if (!this.databaseInstrumentation) {
      return;
    }

    const resultLabel = measurement.ok ? 'ok' : 'error';
    const countKey = labels({
      kind: measurement.kind,
      result: resultLabel,
    });
    this.dbQueries.set(countKey, (this.dbQueries.get(countKey) ?? 0) + 1);

    this.observeDuration(
      this.dbQueryDurations,
      labels({ kind: measurement.kind }),
      DB_QUERY_DURATION_BUCKETS,
      measurement.durationSeconds,
    );
  }

  observeDbPoolWait(measurement: DbPoolWaitMeasurement): void {
    if (!this.databaseInstrumentation) {
      return;
    }

    const resultLabel = measurement.ok ? 'acquired' : 'error';
    const countKey = labels({ result: resultLabel });
    this.dbPoolConnects.set(
      countKey,
      (this.dbPoolConnects.get(countKey) ?? 0) + 1,
    );

    this.observeDuration(
      this.dbPoolWaitDurations,
      countKey,
      DB_POOL_WAIT_DURATION_BUCKETS,
      measurement.durationSeconds,
    );
  }

  enablePasswordHashingInstrumentation(threadpoolSize: number): void {
    this.passwordHashingInstrumentation = true;
    this.passwordHashStats = {
      inFlight: 0,
      waiting: 0,
      threadpoolSize,
    };
  }

  disablePasswordHashingInstrumentation(): void {
    this.passwordHashingInstrumentation = false;
    this.passwordHashStats = {
      inFlight: 0,
      waiting: 0,
      threadpoolSize: 4,
    };
  }

  setPasswordHashStats(stats: PasswordHashStats): void {
    if (!this.passwordHashingInstrumentation) {
      return;
    }

    this.passwordHashStats = stats;
  }

  observePasswordHash(measurement: PasswordHashMeasurement): void {
    if (!this.passwordHashingInstrumentation) {
      return;
    }

    const resultLabel = measurement.ok ? 'ok' : 'error';
    const countKey = labels({
      operation: measurement.operation,
      result: resultLabel,
    });
    this.passwordHashOperations.set(
      countKey,
      (this.passwordHashOperations.get(countKey) ?? 0) + 1,
    );

    const seriesKey = labels({ operation: measurement.operation });
    this.observeDuration(
      this.passwordHashDurations,
      seriesKey,
      PASSWORD_HASH_DURATION_BUCKETS,
      measurement.durationSeconds,
    );
    this.observeDuration(
      this.passwordHashWaits,
      seriesKey,
      PASSWORD_HASH_WAIT_DURATION_BUCKETS,
      measurement.waitSeconds,
    );
  }

  // Called by the slow rate limiter, once per window that refused. When both
  // windows refuse the same attempt, both axes count it: each one really did
  // say no, and an alert on one axis should not depend on the other.
  recordLoginRateLimited(axis: LoginRateLimitAxis): void {
    this.loginRateLimited.set(axis, (this.loginRateLimited.get(axis) ?? 0) + 1);
  }

  // Called by the N1-3 concurrency gate when its queue is full.
  recordLoginBusy(): void {
    this.loginBusy += 1;
  }

  render(): string {
    const lines: string[] = [];

    lines.push(
      '# HELP http_requests_total Total number of HTTP requests handled.',
      '# TYPE http_requests_total counter',
    );

    for (const [key, count] of sortedEntries(this.requests)) {
      lines.push(`http_requests_total{${key}} ${count}`);
    }

    this.appendDurationHistogram(
      lines,
      PREFIX,
      'HTTP request latency in seconds.',
      this.durations,
      HTTP_DURATION_BUCKETS,
    );

    lines.push(
      '# HELP http_requests_in_flight HTTP requests currently being served.',
      '# TYPE http_requests_in_flight gauge',
      `http_requests_in_flight ${this.inFlight}`,
    );

    const businessInFlight = this.businessInFlightProvider?.() ?? 0;
    lines.push(
      '# HELP app_business_requests_in_flight Business requests in flight, excluding health probes and /metrics.',
      '# TYPE app_business_requests_in_flight gauge',
      `app_business_requests_in_flight ${businessInFlight}`,
    );

    this.appendLoginRefusalMetrics(lines);
    this.appendDatabaseMetrics(lines);
    this.appendPasswordHashingMetrics(lines);
    this.appendProcessMetrics(lines);

    return `${lines.join('\n')}\n`;
  }

  // Always rendered, including at zero, so a Prometheus alert can compute
  // `increase(...)` from the first scrape instead of waiting for the first
  // refusal to create the series.
  private appendLoginRefusalMetrics(lines: string[]): void {
    lines.push(
      '# HELP login_rate_limited_total Login attempts refused by the slow rate limit, by axis.',
      '# TYPE login_rate_limited_total counter',
    );

    for (const axis of ['account', 'address'] as const) {
      lines.push(
        `login_rate_limited_total{axis="${axis}"} ${this.loginRateLimited.get(axis) ?? 0}`,
      );
    }

    lines.push(
      '# HELP login_busy_total Login attempts refused by the concurrency gate.',
      '# TYPE login_busy_total counter',
      `login_busy_total ${this.loginBusy}`,
    );
  }

  private appendDatabaseMetrics(lines: string[]): void {
    if (!this.databaseInstrumentation) {
      return;
    }

    lines.push(
      '# HELP db_queries_total SQL statements executed, by statement kind.',
      '# TYPE db_queries_total counter',
    );

    for (const [key, count] of sortedEntries(this.dbQueries)) {
      lines.push(`db_queries_total{${key}} ${count}`);
    }

    this.appendDurationHistogram(
      lines,
      'db_query_duration_seconds',
      'SQL statement execution time in seconds.',
      this.dbQueryDurations,
      DB_QUERY_DURATION_BUCKETS,
    );

    lines.push(
      '# HELP db_pool_connects_total Pool connection acquisitions.',
      '# TYPE db_pool_connects_total counter',
    );

    for (const [key, count] of sortedEntries(this.dbPoolConnects)) {
      lines.push(`db_pool_connects_total{${key}} ${count}`);
    }

    this.appendDurationHistogram(
      lines,
      'db_pool_wait_duration_seconds',
      'Time spent waiting for a PostgreSQL pool connection, in seconds.',
      this.dbPoolWaitDurations,
      DB_POOL_WAIT_DURATION_BUCKETS,
    );

    const stats = this.dbPoolStatsProvider?.();

    if (stats) {
      lines.push(
        '# HELP db_pool_total_connections Connections currently held by the pool.',
        '# TYPE db_pool_total_connections gauge',
        `db_pool_total_connections ${stats.total}`,
        '# HELP db_pool_idle_connections Idle connections in the pool.',
        '# TYPE db_pool_idle_connections gauge',
        `db_pool_idle_connections ${stats.idle}`,
        '# HELP db_pool_waiting_clients Requests waiting for a pool connection.',
        '# TYPE db_pool_waiting_clients gauge',
        `db_pool_waiting_clients ${stats.waiting}`,
      );
    }
  }

  private appendPasswordHashingMetrics(lines: string[]): void {
    if (!this.passwordHashingInstrumentation) {
      return;
    }

    lines.push(
      '# HELP password_hash_operations_total Argon2id derivations, by operation.',
      '# TYPE password_hash_operations_total counter',
    );

    for (const [key, count] of sortedEntries(this.passwordHashOperations)) {
      lines.push(`password_hash_operations_total{${key}} ${count}`);
    }

    this.appendDurationHistogram(
      lines,
      'password_hash_duration_seconds',
      'Argon2id computation time in seconds, excluding the wait for a thread.',
      this.passwordHashDurations,
      PASSWORD_HASH_DURATION_BUCKETS,
    );

    this.appendDurationHistogram(
      lines,
      'password_hash_wait_duration_seconds',
      'Estimated time spent waiting for a free libuv thread, in seconds.',
      this.passwordHashWaits,
      PASSWORD_HASH_WAIT_DURATION_BUCKETS,
    );

    lines.push(
      '# HELP password_hash_in_flight Argon2id derivations submitted and not finished.',
      '# TYPE password_hash_in_flight gauge',
      `password_hash_in_flight ${this.passwordHashStats.inFlight}`,
      '# HELP password_hash_waiting Derivations waiting for a free libuv thread.',
      '# TYPE password_hash_waiting gauge',
      `password_hash_waiting ${this.passwordHashStats.waiting}`,
      '# HELP password_hash_threadpool_size Configured libuv threadpool size.',
      '# TYPE password_hash_threadpool_size gauge',
      `password_hash_threadpool_size ${this.passwordHashStats.threadpoolSize}`,
    );
  }

  private appendDurationHistogram(
    lines: string[],
    name: string,
    help: string,
    seriesMap: Map<string, DurationSeries>,
    buckets: number[],
  ): void {
    lines.push(
      `# HELP ${name} ${help}`,
      `# TYPE ${name} histogram`,
    );

    for (const [key, series] of sortedEntries(seriesMap)) {
      for (let index = 0; index < buckets.length; index += 1) {
        lines.push(
          `${name}_bucket{${key},le="${buckets[index]}"} ${series.buckets[index]}`,
        );
      }

      lines.push(`${name}_bucket{${key},le="+Inf"} ${series.count}`);
      lines.push(`${name}_sum{${key}} ${Number(series.sum.toFixed(6))}`);
      lines.push(`${name}_count{${key}} ${series.count}`);
    }
  }

  private observeDuration(
    seriesMap: Map<string, DurationSeries>,
    key: string,
    buckets: number[],
    durationSeconds: number,
  ): void {
    let series = seriesMap.get(key);

    if (!series) {
      series = {
        buckets: buckets.map(() => 0),
        sum: 0,
        count: 0,
      };
      seriesMap.set(key, series);
    }

    series.count += 1;
    series.sum += durationSeconds;

    // A Prometheus histogram bucket is cumulative: a request slower than 50 ms
    // still counts in every bucket from 50 ms upward, and always in `+Inf`.
    for (let index = 0; index < buckets.length; index += 1) {
      if (durationSeconds <= buckets[index]) {
        series.buckets[index] += 1;
      }
    }
  }

  private appendProcessMetrics(lines: string[]): void {
    const cpu = process.cpuUsage();
    const memory = process.memoryUsage();

    // `cpuUsage` returns microseconds; Prometheus wants seconds.
    lines.push(
      '# HELP process_cpu_seconds_total Total user and system CPU time spent in seconds.',
      '# TYPE process_cpu_seconds_total counter',
      `process_cpu_seconds_total ${((cpu.user + cpu.system) / 1_000_000).toFixed(6)}`,
    );

    lines.push(
      '# HELP process_resident_memory_bytes Resident memory size in bytes.',
      '# TYPE process_resident_memory_bytes gauge',
      `process_resident_memory_bytes ${memory.rss}`,
      '# HELP nodejs_heap_size_used_bytes Heap memory used in bytes.',
      '# TYPE nodejs_heap_size_used_bytes gauge',
      `nodejs_heap_size_used_bytes ${memory.heapUsed}`,
      '# HELP nodejs_heap_size_total_bytes Total heap memory in bytes.',
      '# TYPE nodejs_heap_size_total_bytes gauge',
      `nodejs_heap_size_total_bytes ${memory.heapTotal}`,
      '# HELP nodejs_external_memory_bytes Memory used by C++ objects bound to JavaScript.',
      '# TYPE nodejs_external_memory_bytes gauge',
      `nodejs_external_memory_bytes ${memory.external}`,
    );

    const startTimeSeconds = Date.now() / 1000 - process.uptime();
    lines.push(
      '# HELP process_start_time_seconds Start time of the process since the Unix epoch in seconds.',
      '# TYPE process_start_time_seconds gauge',
      `process_start_time_seconds ${startTimeSeconds.toFixed(3)}`,
    );
  }
}

function sortedEntries<T>(map: Map<string, T>): [string, T][] {
  return [...map.entries()].sort(([left], [right]) =>
    left < right ? -1 : left > right ? 1 : 0,
  );
}

function labels(values: Record<string, string>): string {
  return Object.entries(values)
    .map(([name, value]) => `${name}="${escapeLabelValue(value)}"`)
    .join(',');
}

// Prometheus label values need three escapes: backslash, double quote and
// newline. Without them, a crafted route could break the exposition format.
export function escapeLabelValue(value: string): string {
  return value
    .replaceAll('\\', '\\\\')
    .replaceAll('"', '\\"')
    .replaceAll('\n', '\\n');
}
