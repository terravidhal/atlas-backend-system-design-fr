// Staged load runner for atlas-core, week 4.
//
// Why this file exists: the v0 baseline (load/baseline-runner.mjs) only holds a
// single plateau at 20 req/s. Week 4 asks a different question: at which
// arrival rate does the p95 break (the "knee"), and what is the bottleneck at
// that point — the API CPU, the PostgreSQL CPU, or the connection pool?
//
// The runner drives fixed open-loop rates (40, 80, 160 req/s by default), one
// rate at a time, and records for each rate:
//   - client-side p50 / p95 / p99 / max and the error rate;
//   - the API CPU and RSS, read from `/metrics`;
//   - the PostgreSQL CPU, read from `/proc` (sum of the cluster's processes);
//   - the PostgreSQL connections, grouped by application name.
// It also diffs the API latency histogram between the start and the end of each
// rate, so the server-side and client-side tails can be compared.
//
// Two modes:
//   1. Default: start a throwaway PostgreSQL (embedded-postgres), apply the
//      real migrations, seed rows, start the compiled API on 127.0.0.1 and
//      drive the load. Everything is stopped and removed at the end.
//   2. --base-url=http://127.0.0.1:3000 [--database-url=...]: drive an
//      instance managed elsewhere (for example the Docker Compose stack).
//
// Safety on the shared lab machine: binds to 127.0.0.1 only, uses its own ports (55436
// for PostgreSQL, 3922 for the API), lowers its own priority to `nice 19` (the
// child API and PostgreSQL inherit it), and lasts well under two minutes:
//
//   timeout --signal=INT --kill-after=30s 150s \
//     node load/knee-runner.mjs --rates=40,80,160 --duration=20
//
// Run it after `npm run build`: it starts `node dist/main.js`.

import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import EmbeddedPostgres from 'embedded-postgres';
import { DataSource } from 'typeorm';
import { buildDataSourceOptions } from '../dist/config/database.config.js';
import { CreateTasksTable1765000000000 } from '../dist/migrations/1765000000000-CreateTasksTable.js';

const PG_PORT = 55436;
const API_PORT = 3922;
const TARGET_ROUTE = '/tasks?page=1&limit=20';
const SEED_ROWS = 500;
const PG_DIRECTORY = join(tmpdir(), 'atlas-core-knee-pg');
const DATABASE = 'atlas_knee';
const PG_PASSWORD = randomUUID();
const API_APPLICATION_NAME = 'atlas-api';
const RUNNER_APPLICATION_NAME = 'atlas-runner';

const DEFAULT_RATES = [40, 80, 160];
const DEFAULT_SECONDS = 20;
const MAX_IN_FLIGHT = 512;
const REQUEST_TIMEOUT_MS = 5000;
const SAMPLE_INTERVAL_MS = 1000;
const CLK_TCK = 100;

function readOptions() {
  const options = {
    rates: DEFAULT_RATES,
    durationSeconds: DEFAULT_SECONDS,
    warmupSeconds: 8,
    seedRows: SEED_ROWS,
    baseUrl: null,
    databaseUrl: null,
  };

  for (const argument of process.argv.slice(2)) {
    if (argument.startsWith('--rates=')) {
      options.rates = argument
        .slice('--rates='.length)
        .split(',')
        .map((value) => Number.parseFloat(value))
        .filter((value) => Number.isFinite(value) && value > 0);
    } else if (argument.startsWith('--duration=')) {
      options.durationSeconds = Number.parseFloat(
        argument.slice('--duration='.length),
      );
    } else if (argument.startsWith('--seed=')) {
      options.seedRows = Number.parseInt(argument.slice('--seed='.length), 10);
    } else if (argument.startsWith('--warmup=')) {
      options.warmupSeconds = Number.parseFloat(
        argument.slice('--warmup='.length),
      );
    } else if (argument.startsWith('--base-url=')) {
      options.baseUrl = argument.slice('--base-url='.length);
    } else if (argument.startsWith('--database-url=')) {
      options.databaseUrl = argument.slice('--database-url='.length);
    }
  }

  if (options.rates.length === 0) {
    throw new Error('At least one positive --rates=... is required.');
  }

  if (!(options.durationSeconds > 0)) {
    throw new Error('--duration=... must be a positive number of seconds.');
  }

  return options;
}

function sleep(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function percentile(sorted, value) {
  if (sorted.length === 0) {
    return null;
  }

  const index = Math.min(
    sorted.length - 1,
    Math.ceil((value / 100) * sorted.length) - 1,
  );

  return sorted[index];
}

async function readMetricsText(base) {
  const response = await fetch(`${base}/metrics`, {
    signal: AbortSignal.timeout(2000),
  });

  if (!response.ok) {
    throw new Error(`/metrics returned HTTP ${response.status}`);
  }

  return response.text();
}

function parseMetric(text, name) {
  for (const line of text.split('\n')) {
    if (line.startsWith(`${name} `)) {
      return Number.parseFloat(line.slice(name.length + 1));
    }
  }

  return null;
}

// The list route is labelled `/tasks` by the middleware (Express matched path),
// so its histogram series is stable and easy to diff.
function parseTaskHistogram(text) {
  const buckets = new Map();
  let count = 0;
  let sum = 0;

  for (const line of text.split('\n')) {
    if (
      line.startsWith('http_request_duration_seconds_bucket{') &&
      line.includes('route="/tasks"')
    ) {
      const match = /le="([^"]+)"\}\s+(\d+)$/.exec(line);
      if (match) {
        buckets.set(match[1], Number.parseInt(match[2], 10));
      }
    } else if (
      line.startsWith('http_request_duration_seconds_count{') &&
      line.includes('route="/tasks"')
    ) {
      count = Number.parseInt(line.slice(line.lastIndexOf(' ') + 1), 10);
    } else if (
      line.startsWith('http_request_duration_seconds_sum{') &&
      line.includes('route="/tasks"')
    ) {
      sum = Number.parseFloat(line.slice(line.lastIndexOf(' ') + 1));
    }
  }

  return { buckets, count, sum };
}

async function readApiSnapshot(base) {
  const text = await readMetricsText(base);

  return {
    cpuSeconds: parseMetric(text, 'process_cpu_seconds_total'),
    rssBytes: parseMetric(text, 'process_resident_memory_bytes'),
    heapUsedBytes: parseMetric(text, 'nodejs_heap_size_used_bytes'),
    inFlight: parseMetric(text, 'http_requests_in_flight'),
    taskHistogram: parseTaskHistogram(text),
  };
}

async function waitForReady(base, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${base}/health/ready`, {
        signal: AbortSignal.timeout(2000),
      });

      if (response.ok) {
        return;
      }
    } catch {
      // The process is still starting.
    }

    await sleep(250);
  }

  throw new Error(`API at ${base} did not become ready in ${timeoutMs} ms`);
}

// Read every process stat once and keep the fields needed to build the process
// tree and to sum CPU. `/proc/<pid>/stat` has a variable-length `comm` field in
// parentheses, so the split starts after the last `)`.
async function readProcessTable() {
  const entries = await readdir('/proc');
  const table = new Map();

  for (const entry of entries) {
    if (!/^\d+$/.test(entry)) {
      continue;
    }

    try {
      const stat = await readFile(`/proc/${entry}/stat`, 'utf8');
      const close = stat.lastIndexOf(')');
      const comm = stat.slice(stat.indexOf('(') + 1, close);
      const fields = stat.slice(close + 2).split(' ');

      table.set(Number(entry), {
        comm,
        ppid: Number(fields[1]),
        utime: Number(fields[11]),
        stime: Number(fields[12]),
      });
    } catch {
      // A process can exit between readdir and readFile. Ignore it.
    }
  }

  return table;
}

async function readCommandLine(pid) {
  try {
    const raw = await readFile(`/proc/${pid}/cmdline`, 'utf8');

    return raw.replaceAll('\0', ' ').trim();
  } catch {
    return '';
  }
}

// The PostgreSQL cluster is identified by its data directory in the postmaster
// command line; every backend is a descendant of that postmaster. Summing the
// whole tree gives the CPU of the database, not of a single connection.
async function readPostgresCpuTicks(databaseDirectory) {
  const table = await readProcessTable();
  const children = new Map();

  for (const [pid, processInfo] of table) {
    const siblings = children.get(processInfo.ppid) ?? [];
    siblings.push(pid);
    children.set(processInfo.ppid, siblings);
  }

  const roots = [];

  for (const [pid, processInfo] of table) {
    const commandLine = await readCommandLine(pid);
    const isOurCluster =
      commandLine.includes(databaseDirectory) &&
      processInfo.comm.includes('postgres');

    if (isOurCluster) {
      roots.push(pid);
    }
  }

  const seen = new Set();
  const stack = [...roots];

  while (stack.length > 0) {
    const pid = stack.pop();

    if (seen.has(pid)) {
      continue;
    }

    seen.add(pid);
    stack.push(...(children.get(pid) ?? []));
  }

  let ticks = 0;

  for (const pid of seen) {
    const processInfo = table.get(pid);
    if (processInfo) {
      ticks += processInfo.utime + processInfo.stime;
    }
  }

  return { ticks, processCount: seen.size };
}

async function readConnectionSnapshot(dataSource) {
  const [row] = await dataSource.query(
    `SELECT
       count(*) FILTER (WHERE true)::int AS total,
       count(*) FILTER (WHERE application_name = $1)::int AS api,
       count(*) FILTER (WHERE application_name = $1 AND state = 'active')::int AS api_active,
       count(*) FILTER (WHERE application_name = $2)::int AS runner,
       count(*) FILTER (WHERE state = 'active')::int AS active
     FROM pg_stat_activity
     WHERE datname = current_database()`,
    [API_APPLICATION_NAME, RUNNER_APPLICATION_NAME],
  );

  return {
    total: row.total,
    api: row.api,
    apiActive: row.api_active,
    runner: row.runner,
    active: row.active,
  };
}

async function startEphemeralStack(seedRows) {
  await rm(PG_DIRECTORY, { recursive: true, force: true });

  const pg = new EmbeddedPostgres({
    databaseDir: PG_DIRECTORY,
    user: 'atlas',
    password: PG_PASSWORD,
    port: PG_PORT,
    persistent: false,
    autoRehydrateSymlinks: true,
    onLog: () => undefined,
  });

  await pg.initialise();
  await pg.start();
  await pg.createDatabase(DATABASE);

  const runnerUrl = `postgres://atlas:${PG_PASSWORD}@localhost:${PG_PORT}/${DATABASE}?application_name=${RUNNER_APPLICATION_NAME}`;
  const apiUrl = `postgres://atlas:${PG_PASSWORD}@localhost:${PG_PORT}/${DATABASE}?application_name=${API_APPLICATION_NAME}`;
  const dataSource = new DataSource(
    buildDataSourceOptions({ url: runnerUrl, logging: false }, [
      CreateTasksTable1765000000000,
    ]),
  );
  await dataSource.initialize();
  await dataSource.runMigrations();

  // Same 500 rows as the v0 baseline, so the two runs are comparable.
  await dataSource.query(
    `INSERT INTO tasks (id, title, description, status, created_at, updated_at)
     SELECT gen_random_uuid(),
            'Seeded task ' || g,
            NULL,
            'todo',
            now() - g * interval '1 minute',
            now()
     FROM generate_series(1, $1) AS g`,
    [seedRows],
  );
  // Update planner statistics now, so autovacuum does not fire in the middle
  // of the first measured rate and create a false latency tail.
  await dataSource.query('ANALYZE tasks');

  const api = spawn(process.execPath, ['dist/main.js'], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      NODE_ENV: 'production',
      PORT: String(API_PORT),
      DATABASE_URL: apiUrl,
      DATABASE_LOGGING: 'false',
      MIGRATIONS_ON_START: 'false',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let apiOutput = '';
  api.stdout.on('data', (chunk) => {
    apiOutput += chunk.toString();
  });
  api.stderr.on('data', (chunk) => {
    apiOutput += chunk.toString();
  });

  return {
    base: `http://127.0.0.1:${API_PORT}`,
    databaseUrl: runnerUrl,
    dataSource,
    async stop() {
      api.kill('SIGTERM');
      await new Promise((resolve) => {
        const timer = setTimeout(() => {
          api.kill('SIGKILL');
          resolve();
        }, 5000);
        api.once('exit', () => {
          clearTimeout(timer);
          resolve();
        });
      });

      await dataSource.destroy();
      await pg.stop();
      await rm(PG_DIRECTORY, { recursive: true, force: true });

      return apiOutput;
    },
  };
}

function makeHttpClient(base) {
  const target = new URL(base);
  const httpPool = http.globalAgent;
  httpPool.keepAlive = true;
  httpPool.maxSockets = MAX_IN_FLIGHT;

  return {
    get() {
      return new Promise((resolve) => {
        const start = process.hrtime.bigint();
        const request = http.request(
          {
            protocol: target.protocol,
            hostname: target.hostname,
            port: target.port || 80,
            path: TARGET_ROUTE,
            method: 'GET',
            headers: { connection: 'keep-alive' },
          },
          (response) => {
            let bytes = 0;
            response.on('data', (chunk) => {
              bytes += chunk.length;
            });
            response.on('end', () => {
              resolve({
                status: response.statusCode,
                seconds: Number(process.hrtime.bigint() - start) / 1e9,
                bytes,
              });
            });
          },
        );

        request.setTimeout(REQUEST_TIMEOUT_MS, () => {
          request.destroy(new Error('timeout'));
        });
        request.on('error', (error) => {
          resolve({
            status: 'network_error',
            seconds: Number(process.hrtime.bigint() - start) / 1e9,
            error: error.code ?? error.message,
          });
        });        request.end();
      });
    },
    close() {
      httpPool.destroy();
    },
  };
}

async function runTier(client, rate, durationSeconds) {
  const latencies = [];
  const statuses = new Map();
  let issued = 0;
  let completed = 0;
  let failed = 0;
  let dropped = 0;
  let inFlight = 0;
  let generatorInFlightMax = 0;

  const startedAt = process.hrtime.bigint();

  await new Promise((resolve) => {
    let due = 0;
    let last = process.hrtime.bigint();

    const tick = setInterval(() => {
      const now = process.hrtime.bigint();
      const elapsedSeconds = Number(now - startedAt) / 1e9;
      const deltaSeconds = Number(now - last) / 1e9;
      last = now;
      due += rate * deltaSeconds;

      while (due >= 1) {
        due -= 1;
        issued += 1;

        if (inFlight < MAX_IN_FLIGHT) {
          inFlight += 1;
          generatorInFlightMax = Math.max(generatorInFlightMax, inFlight);

          client
            .get()
            .then((result) => {
              latencies.push(result.seconds);
              completed += 1;
              const label =
                typeof result.status === 'string'
                  ? `${result.status}:${result.error ?? 'unknown'}`
                  : result.status;
              statuses.set(label, (statuses.get(label) ?? 0) + 1);

              if (result.status !== 200) {
                failed += 1;
              }
            })
            .finally(() => {
              inFlight -= 1;
            });
        } else {
          dropped += 1;
        }
      }

      if (elapsedSeconds >= durationSeconds) {
        clearInterval(tick);
        resolve();
      }
    }, 25);
  });

  // Let the requests already in flight finish before the next rate starts.
  const drainDeadline = Date.now() + 15000;
  while (inFlight > 0 && Date.now() < drainDeadline) {
    await sleep(50);
  }

  const wallSeconds = Number(process.hrtime.bigint() - startedAt) / 1e9;
  latencies.sort((left, right) => left - right);

  const sum = latencies.reduce((total, value) => total + value, 0);

  return {
    wallSeconds,
    scheduledSeconds: durationSeconds,
    issued,
    completed,
    failed,
    dropped,
    generatorInFlightMax,
    statuses: Object.fromEntries(
      [...statuses.entries()].sort(([left], [right]) =>
        String(left) < String(right) ? -1 : 1,
      ),
    ),
    achievedRate: completed / wallSeconds,
    issuedRate: issued / (durationSeconds > 0 ? durationSeconds : 1),
    latencyMs: {
      p50: percentile(latencies, 50) * 1000,
      p95: percentile(latencies, 95) * 1000,
      p99: percentile(latencies, 99) * 1000,
      max: (latencies.at(-1) ?? 0) * 1000,
      mean: latencies.length > 0 ? (sum / latencies.length) * 1000 : null,
    },
    over100ms: latencies.filter((value) => value > 0.1).length,
    over250ms: latencies.filter((value) => value > 0.25).length,
    over500ms: latencies.filter((value) => value > 0.5).length,
    over1000ms: latencies.filter((value) => value > 1).length,
  };
}

function diffHistogram(before, after) {
  const count = Math.max(0, after.count - before.count);
  const sum = after.sum - before.sum;
  const buckets = new Map();

  for (const [label, value] of after.buckets) {
    buckets.set(label, Math.max(0, value - (before.buckets.get(label) ?? 0)));
  }

  const atOrBelow = (label) => buckets.get(label) ?? 0;
  const p50 = count * 0.5;
  const p95 = count * 0.95;
  const p99 = count * 0.99;
  let p50Upper = null;
  let p95Upper = null;
  let p99Upper = null;

  for (const label of buckets.keys()) {
    if (label === '+Inf') {
      continue;
    }

    const upper = Number.parseFloat(label);

    if (p50Upper === null && atOrBelow(label) >= p50) {
      p50Upper = upper;
    }
    if (p95Upper === null && atOrBelow(label) >= p95) {
      p95Upper = upper;
    }
    if (p99Upper === null && atOrBelow(label) >= p99) {
      p99Upper = upper;
    }
  }

  return {
    count,
    meanMs: count > 0 ? (sum / count) * 1000 : null,
    over100ms: Math.max(0, count - atOrBelow('0.1')),
    over250ms: Math.max(0, count - atOrBelow('0.25')),
    over500ms: Math.max(0, count - atOrBelow('0.5')),
    over1000ms: Math.max(0, count - atOrBelow('1')),
    p50BucketUpperSeconds: p50Upper,
    p95BucketUpperSeconds: p95Upper,
    p99BucketUpperSeconds: p99Upper,
    buckets: Object.fromEntries(
      [...buckets.entries()].sort(
        ([left], [right]) =>
          (left === '+Inf' ? Infinity : Number(left)) -
          (right === '+Inf' ? Infinity : Number(right)),
      ),
    ),
  };
}

function summariseSamples(samples) {
  const numbersOf = (key) =>
    samples.map((sample) => sample[key]).filter((value) => Number.isFinite(value));
  const maxOf = (key) => {
    const values = numbersOf(key);
    return values.length > 0 ? Math.max(...values) : null;
  };
  const meanOf = (key) => {
    const values = numbersOf(key);
    return values.length > 0
      ? values.reduce((total, value) => total + value, 0) / values.length
      : null;
  };

  return {
    samples: samples.length,
    inFlightMax: maxOf('inFlight'),
    apiConnectionsMax: maxOf('apiConnections'),
    apiActiveMax: maxOf('apiActive'),
    totalConnectionsMax: maxOf('totalConnections'),
    apiConnectionsMean: meanOf('apiConnections'),
    apiActiveMean: meanOf('apiActive'),
    rssMaxBytes: maxOf('rssBytes'),
  };
}

function commitHash() {
  try {
    return execFileSync('git', ['rev-parse', '--short', 'HEAD'], {
      encoding: 'utf8',
    }).trim();
  } catch {
    return null;
  }
}

async function main() {
  const options = readOptions();

  try {
    os.setPriority(19);
  } catch {
    // Lowering priority is best-effort; the run is short either way.
  }

  let stack = null;
  let dataSource = null;
  let pgDirectoryForCpu = null;

  try {
    let base;

    if (options.baseUrl) {
      base = options.baseUrl;
      console.log(`Driving an existing instance at ${base}`);
      await waitForReady(base);

      if (options.databaseUrl) {
        dataSource = new DataSource(
          buildDataSourceOptions({ url: options.databaseUrl, logging: false }),
        );
        await dataSource.initialize();
        console.log('Reading PostgreSQL connections over --database-url.');
      }
    } else {
      stack = await startEphemeralStack(options.seedRows);
      base = stack.base;
      dataSource = stack.dataSource;
      pgDirectoryForCpu = PG_DIRECTORY;
      console.log(`Starting an ephemeral stack at ${base}`);
      await waitForReady(base);
    }

    const maxConnections = dataSource
      ? (
          await dataSource.query(
            `SELECT current_setting('max_connections')::int AS value`,
          )
        )[0].value
      : null;

    const client = makeHttpClient(base);

    // Warm up: fill keep-alive sockets and the PostgreSQL pool before measuring.
    for (let index = 0; index < 40; index += 1) {
      await client.get();
    }

    if (options.warmupSeconds > 0) {
      const warmupRate = Math.min(40, options.rates[0]);
      console.log(`Warm-up: ${options.warmupSeconds} s at ${warmupRate} req/s (discarded).`);
      await runTier(client, warmupRate, options.warmupSeconds);
    }

    const tiers = [];

    for (const rate of options.rates) {
      const before = {
        api: await readApiSnapshot(base),
        pg: pgDirectoryForCpu
          ? await readPostgresCpuTicks(pgDirectoryForCpu)
          : null,
      };

      const samples = [];
      const sampler = dataSource
        ? setInterval(async () => {
            try {
              const [api, connections] = await Promise.all([
                readApiSnapshot(base),
                readConnectionSnapshot(dataSource),
              ]);
              samples.push({
                inFlight: api.inFlight,
                rssBytes: api.rssBytes,
                apiConnections: connections.api,
                apiActive: connections.apiActive,
                totalConnections: connections.total,
              });
            } catch {
              // A sample can fail while the API is busy; the run continues.
            }
          }, SAMPLE_INTERVAL_MS)
        : null;

      const generatorBefore = process.cpuUsage();
      const tier = await runTier(client, rate, options.durationSeconds);
      const generatorUsage = process.cpuUsage(generatorBefore);

      if (sampler) {
        clearInterval(sampler);
      }

      const after = {
        api: await readApiSnapshot(base),
        pg: pgDirectoryForCpu
          ? await readPostgresCpuTicks(pgDirectoryForCpu)
          : null,
      };

      const apiCpuSeconds =
        after.api.cpuSeconds !== null && before.api.cpuSeconds !== null
          ? after.api.cpuSeconds - before.api.cpuSeconds
          : null;
      const pgCpuSeconds =
        after.pg && before.pg
          ? Math.max(0, after.pg.ticks - before.pg.ticks) / CLK_TCK
          : null;

      const row = {
        targetRate: rate,
        ...tier,
        tailRatioP99P50:
          tier.latencyMs.p50 > 0 ? tier.latencyMs.p99 / tier.latencyMs.p50 : null,
        api: {
          cpuSeconds: apiCpuSeconds,
          cpuFractionOfOneCore:
            apiCpuSeconds === null
              ? null
              : apiCpuSeconds / (tier.wallSeconds > 0 ? tier.wallSeconds : 1),
          rssMaxBytes: after.api.rssBytes,
          heapUsedMaxBytes: after.api.heapUsedBytes,
          inFlightMax: after.api.inFlight,
          histogram: diffHistogram(before.api.taskHistogram, after.api.taskHistogram),
        },
        generator: {
          cpuSeconds: (generatorUsage.user + generatorUsage.system) / 1e6,
          cpuFractionOfOneCore:
            (generatorUsage.user + generatorUsage.system) /
            1e6 /
            (tier.wallSeconds > 0 ? tier.wallSeconds : 1),
        },
        postgresql: {
          available: pgCpuSeconds !== null || dataSource !== null,
          cpuSeconds: pgCpuSeconds,
          cpuFractionOfOneCore:
            pgCpuSeconds === null
              ? null
              : pgCpuSeconds / (tier.wallSeconds > 0 ? tier.wallSeconds : 1),
          processCount: after.pg ? after.pg.processCount : null,
          maxConnections,
          connections: summariseSamples(samples),
        },
      };

      tiers.push(row);

      console.log(
        `rate ${String(rate).padStart(3)} req/s | p50 ${row.latencyMs.p50.toFixed(1)} ms | p95 ${row.latencyMs.p95.toFixed(1)} ms | p99 ${row.latencyMs.p99.toFixed(1)} ms | done ${row.completed} | err ${row.failed} | drop ${row.dropped} | api ${(row.api.cpuFractionOfOneCore * 100).toFixed(1)} % | pg ${
          row.postgresql.cpuFractionOfOneCore === null
            ? 'n/a'
            : `${(row.postgresql.cpuFractionOfOneCore * 100).toFixed(1)} %`
        } | gen ${(row.generator.cpuFractionOfOneCore * 100).toFixed(1)} %`,
      );
    }

    client.close();

    const summary = {
      generatedAt: new Date().toISOString(),
      kind: 'knee',
      commit: commitHash(),
      target: base,
      route: TARGET_ROUTE,
      mode: options.baseUrl ? 'external' : 'ephemeral',
      machine: {
        cpus: os.cpus().length,
        totalMemoryBytes: os.totalmem(),
        platform: `${os.platform()} ${os.release()}`,
        node: process.version,
      },
      seedRows: options.baseUrl ? null : options.seedRows,
      durationSeconds: options.durationSeconds,
      warmupSeconds: options.warmupSeconds,
      rates: options.rates,
      applicationNames: {
        api: API_APPLICATION_NAME,
        runner: RUNNER_APPLICATION_NAME,
      },
      tiers,
    };

    await mkdir('mesures', { recursive: true });
    const filename = `mesures/knee-${summary.generatedAt.replaceAll(':', '-')}.json`;
    await writeFile(filename, `${JSON.stringify(summary, null, 2)}\n`);

    console.log('');
    console.log('=== atlas-core knee ===');
    console.log(`commit          ${summary.commit ?? 'unknown'}`);
    console.log(`written         ${filename}`);
  } finally {
    if (dataSource && !stack) {
      await dataSource.destroy();
    }

    if (stack) {
      const output = await stack.stop();

      if (output.trim()) {
        console.log('');
        console.log('--- API output (tail) ---');
        console.log(output.trim().split('\n').slice(-10).join('\n'));
      }
    }
  }
}

await main();
