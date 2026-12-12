// Week 6 replay: the week-4 knee scenario on the final authenticated state.
//
// Why this file exists: week 4 measured 40 / 80 / 160 req/s on the public
// `/tasks` route. Week 5 removed that route and put tasks behind an access
// token and a workspace. The historical runner must keep targeting the commit
// it measured, so this file replays the same tiers against the current API:
// it registers an account, logs in, creates a workspace, seeds 500 tasks in
// that workspace, then holds the same 40 / 80 / 160 req/s tiers on
// `GET /workspaces/:workspaceId/tasks?page=1&limit=20`.
//
// It records, per tier:
//   - client-side p50 / p95 / p99 / max and the error rate;
//   - API CPU and RSS from `/metrics`;
//   - PostgreSQL CPU from `/proc`, and connections by application name;
//   - the server-side latency histogram, diffed between tier start and end.
//
// Safety on the shared lab machine: binds to 127.0.0.1 only, uses its own ports
// (55437 for PostgreSQL, 3924 for the API), lowers its priority to nice 19, and
// lasts under two minutes. Everything is stopped and removed in a finally.
//
//   npm run build
//   timeout --signal=INT --kill-after=30s 150s \
//     nice -n 19 node load/knee-final-runner.mjs --rates=40,80,160 --duration=20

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
import { CreateAuthAndWorkspaces1765000000001 } from '../dist/migrations/1765000000001-CreateAuthAndWorkspaces.js';

const PG_PORT = 55437;
const API_PORT = 3924;
const SEED_ROWS = 500;
const PG_DIRECTORY = join(tmpdir(), 'atlas-core-knee-final-pg');
const DATABASE = 'atlas_knee_final';
const PG_PASSWORD = randomUUID();
const API_APPLICATION_NAME = 'atlas-api';
const RUNNER_APPLICATION_NAME = 'atlas-runner';
const JWT_SECRET = `measure_only_${randomUUID()}`;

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

// The nested list route is labelled `/workspaces/:workspaceId/tasks` by the
// tracing middleware (Express matched path), not by the raw path with a UUID.
function parseTaskHistogram(text, route) {
  const buckets = new Map();
  let count = 0;
  let sum = 0;
  const routeLabel = `route="${route}"`;

  for (const line of text.split('\n')) {
    if (
      line.startsWith('http_request_duration_seconds_bucket{') &&
      line.includes(routeLabel)
    ) {
      const match = /le="([^"]+)"\}\s+(\d+)$/.exec(line);
      if (match) {
        buckets.set(match[1], Number.parseInt(match[2], 10));
      }
    } else if (
      line.startsWith('http_request_duration_seconds_count{') &&
      line.includes(routeLabel)
    ) {
      count = Number.parseInt(line.slice(line.lastIndexOf(' ') + 1), 10);
    } else if (
      line.startsWith('http_request_duration_seconds_sum{') &&
      line.includes(routeLabel)
    ) {
      sum = Number.parseFloat(line.slice(line.lastIndexOf(' ') + 1));
    }
  }

  return { buckets, count, sum };
}

async function readApiSnapshot(base, route) {
  const text = await readMetricsText(base);

  return {
    cpuSeconds: parseMetric(text, 'process_cpu_seconds_total'),
    rssBytes: parseMetric(text, 'process_resident_memory_bytes'),
    heapUsedBytes: parseMetric(text, 'nodejs_heap_size_used_bytes'),
    inFlight: parseMetric(text, 'http_requests_in_flight'),
    taskHistogram: parseTaskHistogram(text, route),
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

async function jsonRequest(base, method, path, body, token) {
  const headers = {};

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${base}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  const text = await response.text();

  return {
    status: response.status,
    body: text ? JSON.parse(text) : null,
  };
}

// Register, log in, create a workspace and seed its tasks through the real
// routes. Used both by the throwaway stack and by the external (container)
// mode, so both modes measure the same authenticated read path.
async function prepareScenario(base, dataSource) {
  const email = `knee-final-${Date.now()}@example.test`;
  const password = randomUUID();
  const registration = await jsonRequest(base, 'POST', '/auth/register', {
    email,
    password,
  });

  if (registration.status !== 201) {
    throw new Error(`Registration failed with ${registration.status}.`);
  }

  const login = await jsonRequest(base, 'POST', '/auth/login', {
    email,
    password,
  });

  if (login.status !== 200 || typeof login.body?.accessToken !== 'string') {
    throw new Error(`Login failed with ${login.status}.`);
  }

  const workspace = await jsonRequest(
    base,
    'POST',
    '/workspaces',
    { name: 'Knee final' },
    login.body.accessToken,
  );

  if (workspace.status !== 201 || typeof workspace.body?.id !== 'string') {
    throw new Error(`Workspace creation failed with ${workspace.status}.`);
  }

  const workspaceId = workspace.body.id;

  await dataSource.query(
    `INSERT INTO tasks (id, workspace_id, title, description, status, created_at, updated_at)
     SELECT gen_random_uuid(), $2, 'Seeded task ' || g, NULL, 'todo',
            now() - g * interval '1 minute', now()
     FROM generate_series(1, $1) AS g`,
    [SEED_ROWS, workspaceId],
  );
  await dataSource.query('ANALYZE tasks');

  return { token: login.body.accessToken, workspaceId };
}

async function startEphemeralStack() {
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
      CreateAuthAndWorkspaces1765000000001,
    ]),
  );
  await dataSource.initialize();
  await dataSource.runMigrations();

  const api = spawn(process.execPath, ['dist/main.js'], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      NODE_ENV: 'production',
      PORT: String(API_PORT),
      DATABASE_URL: apiUrl,
      DATABASE_LOGGING: 'false',
      MIGRATIONS_ON_START: 'false',
      JWT_SECRET,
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

  const base = `http://127.0.0.1:${API_PORT}`;
  await waitForReady(base);

  // Use the real routes so the replay includes authentication and the
  // workspace guard, exactly like a client.
  const { token, workspaceId } = await prepareScenario(base, dataSource);

  return {
    base,
    token,
    workspaceId,
    route: `/workspaces/${workspaceId}/tasks?page=1&limit=20`,
    databaseUrl: runnerUrl,
    dataSource,
    external: false,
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

// External mode: the API and the database already run elsewhere (for example
// the Docker Compose stack under `--cpus 2 --memory 2g`). The runner creates an
// account, a workspace and its tasks, then drives the same tiers. PostgreSQL
// CPU is not read from /proc here: the container has its own cgroup, so the
// caller samples `docker stats` instead and this JSON leaves that field null.
async function startExternalStack(options) {
  const dataSource = new DataSource(
    buildDataSourceOptions({ url: options.databaseUrl, logging: false }, []),
  );
  await dataSource.initialize();

  const base = options.baseUrl;
  await waitForReady(base);

  const { token, workspaceId } = await prepareScenario(base, dataSource);

  return {
    base,
    token,
    workspaceId,
    route: `/workspaces/${workspaceId}/tasks?page=1&limit=20`,
    databaseUrl: options.databaseUrl,
    dataSource,
    external: true,
    async stop() {
      await dataSource.destroy();

      return '';
    },
  };
}

function makeHttpClient(base, route, token) {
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
            path: route,
            method: 'GET',
            headers: {
              connection: 'keep-alive',
              authorization: `Bearer ${token}`,
            },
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
        });
        request.end();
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

  try {
    stack =
      options.baseUrl && options.databaseUrl
        ? await startExternalStack(options)
        : await startEphemeralStack();
    dataSource = stack.dataSource;
    const base = stack.base;
    const route = stack.route;
    // The histogram label is the matched route, without the concrete UUID.
    const routeLabel = '/workspaces/:workspaceId/tasks';

    console.log(
      `${stack.external ? 'External' : 'Ephemeral'} authenticated stack at ${base}`,
    );
    console.log(`Route under load: ${route.replace(stack.workspaceId, ':workspaceId')}`);

    const maxConnections = dataSource
      ? (
          await dataSource.query(
            `SELECT current_setting('max_connections')::int AS value`,
          )
        )[0].value
      : null;

    const client = makeHttpClient(base, route, stack.token);

    for (let index = 0; index < 40; index += 1) {
      await client.get();
    }

    if (options.warmupSeconds > 0) {
      const warmupRate = Math.min(40, options.rates[0]);
      console.log(
        `Warm-up: ${options.warmupSeconds} s at ${warmupRate} req/s (discarded).`,
      );
      await runTier(client, warmupRate, options.warmupSeconds);
    }

    const tiers = [];

    for (const rate of options.rates) {
      const before = {
        api: await readApiSnapshot(base, routeLabel),
        pg: stack.external ? null : await readPostgresCpuTicks(PG_DIRECTORY),
      };

      const samples = [];
      const sampler = setInterval(async () => {
        try {
          const [api, connections] = await Promise.all([
            readApiSnapshot(base, routeLabel),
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
      }, SAMPLE_INTERVAL_MS);

      const generatorBefore = process.cpuUsage();
      const tier = await runTier(client, rate, options.durationSeconds);
      const generatorUsage = process.cpuUsage(generatorBefore);

      clearInterval(sampler);

      const after = {
        api: await readApiSnapshot(base, routeLabel),
        pg: stack.external ? null : await readPostgresCpuTicks(PG_DIRECTORY),
      };

      const apiCpuSeconds =
        after.api.cpuSeconds !== null && before.api.cpuSeconds !== null
          ? after.api.cpuSeconds - before.api.cpuSeconds
          : null;
      const pgCpuSeconds =
        before.pg === null || after.pg === null
          ? null
          : Math.max(0, after.pg.ticks - before.pg.ticks) / CLK_TCK;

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
          histogram: diffHistogram(
            before.api.taskHistogram,
            after.api.taskHistogram,
          ),
        },
        generator: {
          cpuSeconds: (generatorUsage.user + generatorUsage.system) / 1e6,
          cpuFractionOfOneCore:
            (generatorUsage.user + generatorUsage.system) /
            1e6 /
            (tier.wallSeconds > 0 ? tier.wallSeconds : 1),
        },
        postgresql: {
          cpuSeconds: pgCpuSeconds,
          cpuFractionOfOneCore:
            pgCpuSeconds === null
              ? null
              : pgCpuSeconds / (tier.wallSeconds > 0 ? tier.wallSeconds : 1),
          processCount: after.pg === null ? null : after.pg.processCount,
          maxConnections,
          connections: summariseSamples(samples),
        },
      };

      tiers.push(row);

      const apiPercent = `${(row.api.cpuFractionOfOneCore * 100).toFixed(1)} %`;
      const pgPercent =
        row.postgresql.cpuFractionOfOneCore === null
          ? 'n/a'
          : `${(row.postgresql.cpuFractionOfOneCore * 100).toFixed(1)} %`;

      console.log(
        `rate ${String(rate).padStart(3)} req/s | p50 ${row.latencyMs.p50.toFixed(1)} ms | p95 ${row.latencyMs.p95.toFixed(1)} ms | p99 ${row.latencyMs.p99.toFixed(1)} ms | done ${row.completed} | err ${row.failed} | drop ${row.dropped} | api ${apiPercent} | pg ${pgPercent} | gen ${(row.generator.cpuFractionOfOneCore * 100).toFixed(1)} %`,
      );
    }

    client.close();

    const summary = {
      generatedAt: new Date().toISOString(),
      kind: 'knee-final',
      commit: commitHash(),
      target: base,
      route: '/workspaces/{workspaceId}/tasks?page=1&limit=20',
      routeLabel,
      mode: stack.external
        ? 'external-authenticated'
        : 'ephemeral-authenticated',
      note:
        'Week-4 40/80/160 req/s scenario replayed on the post-auth API. Each request carries a bearer token; tasks are scoped to one workspace.',
      machine: {
        cpus: os.cpus().length,
        totalMemoryBytes: os.totalmem(),
        platform: `${os.platform()} ${os.release()}`,
        node: process.version,
      },
      seedRows: SEED_ROWS,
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
    const filename = `mesures/knee-final-${summary.generatedAt.replaceAll(':', '-')}.json`;
    await writeFile(filename, `${JSON.stringify(summary, null, 2)}\n`);

    console.log('');
    console.log('=== atlas-core knee (final state) ===');
    console.log(`commit          ${summary.commit ?? 'unknown'}`);
    console.log(`written         ${filename}`);
  } finally {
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
