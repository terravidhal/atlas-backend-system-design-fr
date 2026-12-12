// Reproducible baseline runner for atlas-core.
//
// Why this file exists: the k6 script (load/baseline.js) is the reference
// load generator, but k6 is an external binary and this lab machine does not have it.
// This runner measures the same things with Node only, so the first baseline
// can be produced, dated and repeated without installing anything:
//   - p50 / p95 / p99 latency, throughput and error rate;
//   - API process CPU time and resident memory, read from /metrics.
//
// Two modes:
//   1. Default: start a throwaway PostgreSQL (embedded-postgres), apply the
//      real migrations, seed a few hundred tasks, start the compiled API on
//      127.0.0.1 and drive the load. Everything is stopped and removed at the
//      end, even on failure.
//   2. --base-url=http://127.0.0.1:3000: only drive the load against an
//      already running instance (API and database managed elsewhere).
//
// Safety on the shared lab machine: the load lasts about one minute, binds to
// 127.0.0.1 only, uses free ports (55435 for PostgreSQL, 3921 for the API) and
// is meant to run under `nice` and `timeout`:
//
//   timeout --signal=INT --kill-after=30s 150s \
//     nice -n 19 node load/baseline-runner.mjs
//
// Run it after `npm run build`: the runner starts `node dist/main.js`.

import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import EmbeddedPostgres from 'embedded-postgres';
import { DataSource } from 'typeorm';
import { buildDataSourceOptions } from '../dist/config/database.config.js';
import { CreateTasksTable1765000000000 } from '../dist/migrations/1765000000000-CreateTasksTable.js';

const PG_PORT = 55435;
const API_PORT = 3921;
const API_BASE = `http://127.0.0.1:${API_PORT}`;
const TARGET_ROUTE = '/tasks?page=1&limit=20';
const SEED_ROWS = 500;
const PG_DIRECTORY = join(tmpdir(), 'atlas-core-baseline-pg');
const DATABASE = 'atlas_baseline';
const PG_PASSWORD = randomUUID();

// The exact shape of the k6 scenario (load/baseline.js), expressed in
// seconds: start at 5 req/s, ramp to 20 req/s over 20 s, hold 20 req/s for
// 30 s, then ramp down to 0 over 10 s. Total: 60 s.
const START_RATE = 5;
const STAGES = [
  { target: 20, duration: 20 },
  { target: 20, duration: 30 },
  { target: 0, duration: 10 },
];
const TOTAL_SECONDS = STAGES.reduce((sum, stage) => sum + stage.duration, 0);
const MAX_IN_FLIGHT = 100;
const REQUEST_TIMEOUT_MS = 3000;

function baseUrlFromArgs() {
  const argument = process.argv.find((value) => value.startsWith('--base-url='));

  return argument ? argument.slice('--base-url='.length) : null;
}

function targetRateAt(elapsedSeconds) {
  let cursor = 0;
  let previousTarget = START_RATE;

  for (const stage of STAGES) {
    if (elapsedSeconds <= cursor + stage.duration) {
      const progress = (elapsedSeconds - cursor) / stage.duration;
      return previousTarget + (stage.target - previousTarget) * progress;
    }

    cursor += stage.duration;
    previousTarget = stage.target;
  }

  return 0;
}

function parseMetric(text, name) {
  for (const line of text.split('\n')) {
    if (line.startsWith(`${name} `)) {
      return Number.parseFloat(line.slice(name.length + 1));
    }
  }

  return null;
}

async function readMetrics(base) {
  const response = await fetch(`${base}/metrics`, {
    signal: AbortSignal.timeout(2000),
  });

  if (!response.ok) {
    throw new Error(`/metrics returned HTTP ${response.status}`);
  }

  return response.text();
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

    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  throw new Error(`API at ${base} did not become ready in ${timeoutMs} ms`);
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

  const url = `postgres://atlas:${PG_PASSWORD}@localhost:${PG_PORT}/${DATABASE}`;
  const dataSource = new DataSource(
    buildDataSourceOptions({ url, logging: false }, [
      CreateTasksTable1765000000000,
    ]),
  );
  await dataSource.initialize();
  await dataSource.runMigrations();

  // A few hundred rows make the list query representative: it still uses the
  // (created_at DESC, id DESC) index, but it is no longer an empty table.
  await dataSource.query(
    `INSERT INTO tasks (id, title, description, status, created_at, updated_at)
     SELECT gen_random_uuid(),
            'Seeded task ' || g,
            NULL,
            'todo',
            now() - g * interval '1 minute',
            now()
     FROM generate_series(1, $1) AS g`,
    [SEED_ROWS],
  );

  const api = spawn(process.execPath, ['dist/main.js'], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      NODE_ENV: 'production',
      PORT: String(API_PORT),
      DATABASE_URL: url,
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
    base: API_BASE,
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

async function driveLoad(base) {
  const latencies = [];
  const statuses = new Map();
  const samples = [];
  let inFlight = 0;
  let issued = 0;
  let dropped = 0;
  let failed = 0;

  const startedAt = process.hrtime.bigint();
  const wallStart = Date.now();

  const sample = setInterval(() => {
    readMetrics(base)
      .then((text) => {
        samples.push({
          at: Date.now() - wallStart,
          cpuSeconds: parseMetric(text, 'process_cpu_seconds_total'),
          rss: parseMetric(text, 'process_resident_memory_bytes'),
          heapUsed: parseMetric(text, 'nodejs_heap_size_used_bytes'),
          inFlight: parseMetric(text, 'http_requests_in_flight'),
          requestsTotal: [...text.matchAll(/^http_requests_total\{.*\} (\d+)$/gm)]
            .reduce((sum, match) => sum + Number(match[1]), 0),
        });
      })
      .catch(() => undefined);
  }, 1000);

  const fire = () => {
    issued += 1;
    inFlight += 1;
    const requestStart = process.hrtime.bigint();

    fetch(`${base}${TARGET_ROUTE}`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })
      .then(async (response) => {
        await response.arrayBuffer();
        const seconds =
          Number(process.hrtime.bigint() - requestStart) / 1_000_000_000;
        latencies.push(seconds);
        statuses.set(response.status, (statuses.get(response.status) ?? 0) + 1);

        if (!response.ok) {
          failed += 1;
        }
      })
      .catch(() => {
        failed += 1;
        statuses.set('network_error', (statuses.get('network_error') ?? 0) + 1);
      })
      .finally(() => {
        inFlight -= 1;
      });
  };

  await new Promise((resolve) => {
    let due = 0;
    let last = process.hrtime.bigint();

    const tick = setInterval(() => {
      const now = process.hrtime.bigint();
      const elapsedSeconds = Number(now - startedAt) / 1_000_000_000;
      const deltaSeconds = Number(now - last) / 1_000_000_000;
      last = now;

      const rate = targetRateAt(elapsedSeconds);
      due += rate * deltaSeconds;

      while (due >= 1) {
        due -= 1;

        if (inFlight < MAX_IN_FLIGHT) {
          fire();
        } else {
          dropped += 1;
        }
      }

      if (elapsedSeconds >= TOTAL_SECONDS) {
        clearInterval(tick);
        resolve();
      }
    }, 50);
  });

  // Let the requests already in flight finish, with a hard ceiling so a stuck
  // request cannot block the report.
  const drainDeadline = Date.now() + 10000;
  while (inFlight > 0 && Date.now() < drainDeadline) {
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  clearInterval(sample);

  const wallSeconds = (Date.now() - wallStart) / 1000;
  latencies.sort((left, right) => left - right);

  return {
    wallSeconds,
    issued,
    completed: latencies.length,
    dropped,
    failed,
    statuses: Object.fromEntries(
      [...statuses.entries()].sort(([left], [right]) =>
        String(left) < String(right) ? -1 : 1,
      ),
    ),
    throughput: latencies.length / wallSeconds,
    latencyMs: {
      p50: percentile(latencies, 50) * 1000,
      p95: percentile(latencies, 95) * 1000,
      p99: percentile(latencies, 99) * 1000,
      max: (latencies.at(-1) ?? 0) * 1000,
    },
    samples,
  };
}

function summarise(result) {
  const cpuSamples = result.samples.filter(
    (sample) => Number.isFinite(sample.cpuSeconds),
  );
  const rssSamples = result.samples
    .map((sample) => sample.rss)
    .filter((value) => Number.isFinite(value));
  const heapSamples = result.samples
    .map((sample) => sample.heapUsed)
    .filter((value) => Number.isFinite(value));

  const cpuSeconds =
    cpuSamples.length >= 2
      ? cpuSamples.at(-1).cpuSeconds - cpuSamples[0].cpuSeconds
      : null;
  const cpuFraction =
    cpuSeconds === null
      ? null
      : cpuSeconds / (result.wallSeconds > 0 ? result.wallSeconds : 1);

  return {
    throughput: result.throughput,
    errorRate: result.completed === 0 ? null : result.failed / (result.completed + result.failed),
    latencyMs: result.latencyMs,
    cpu: {
      seconds: cpuSeconds,
      fractionOfOneCore: cpuFraction,
    },
    memory: {
      rssMaxBytes: rssSamples.length > 0 ? Math.max(...rssSamples) : null,
      rssEndBytes: rssSamples.length > 0 ? rssSamples.at(-1) : null,
      heapUsedMaxBytes: heapSamples.length > 0 ? Math.max(...heapSamples) : null,
    },
  };
}

async function main() {
  const baseUrl = baseUrlFromArgs();
  let stack = null;

  try {
    if (baseUrl) {
      console.log(`Driving an existing instance at ${baseUrl}`);
      await waitForReady(baseUrl);
    } else {
      stack = await startEphemeralStack();
      console.log(`Starting an ephemeral stack at ${stack.base}`);
      await waitForReady(stack.base);
    }

    const base = baseUrl ?? stack.base;

    // Warm up: one connection, one query, no measurement yet.
    for (let index = 0; index < 10; index += 1) {
      await fetch(`${base}${TARGET_ROUTE}`, {
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    }

    const before = await readMetrics(base);
    const result = await driveLoad(base);
    const after = await readMetrics(base);

    result.cpuBefore = parseMetric(before, 'process_cpu_seconds_total');
    result.cpuAfter = parseMetric(after, 'process_cpu_seconds_total');

    const summary = summarise(result);
    summary.generatedAt = new Date().toISOString();
    summary.target = base;
    summary.route = TARGET_ROUTE;
    summary.startRate = START_RATE;
    summary.stages = STAGES;
    summary.seedRows = baseUrl ? null : SEED_ROWS;
    summary.issued = result.issued;
    summary.completed = result.completed;
    summary.dropped = result.dropped;
    summary.failed = result.failed;
    summary.statuses = result.statuses;
    summary.wallSeconds = result.wallSeconds;

    await mkdir('mesures', { recursive: true });
    const filename = `mesures/baseline-v0-${summary.generatedAt.replaceAll(
      ':',
      '-',
    )}.json`;
    await writeFile(filename, `${JSON.stringify(summary, null, 2)}\n`);

    console.log('');
    console.log('=== atlas-core baseline v0 ===');
    console.log(`target          ${summary.target}${summary.route}`);
    console.log(`duration        ${summary.wallSeconds.toFixed(1)} s`);
    console.log(
      `requests        ${summary.completed} completed, ${summary.failed} failed, ${summary.dropped} dropped`,
    );
    console.log(`throughput      ${summary.throughput.toFixed(2)} req/s`);
    console.log(
      `latency         p50 ${summary.latencyMs.p50.toFixed(2)} ms | p95 ${summary.latencyMs.p95.toFixed(2)} ms | p99 ${summary.latencyMs.p99.toFixed(2)} ms | max ${summary.latencyMs.max.toFixed(2)} ms`,
    );
    console.log(
      `cpu             ${summary.cpu.fractionOfOneCore === null ? 'n/a' : `${(summary.cpu.fractionOfOneCore * 100).toFixed(1)} % of one core`}`,
    );
    console.log(
      `memory          rss max ${summary.memory.rssMaxBytes === null ? 'n/a' : `${(summary.memory.rssMaxBytes / 1024 / 1024).toFixed(1)} MiB`}, heap max ${summary.memory.heapUsedMaxBytes === null ? 'n/a' : `${(summary.memory.heapUsedMaxBytes / 1024 / 1024).toFixed(1)} MiB`}`,
    );
    console.log(`statuses        ${JSON.stringify(summary.statuses)}`);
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
