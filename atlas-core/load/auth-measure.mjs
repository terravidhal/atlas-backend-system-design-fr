// Week 5 measurement: password hashing cost and login latency.
//
// Why this file exists: week 5 adds Argon2id and refresh-token rotation. Before
// claiming anything about their cost, we measure both with the real code:
//   - hash and verify cost of the configured Argon2id parameters;
//   - registration, sequential login, concurrent login and refresh latency
//     through the real HTTP routes and a real PostgreSQL.
//
// It starts a throwaway PostgreSQL (embedded-postgres), applies the real
// migrations, starts the compiled API on 127.0.0.1 and removes everything in a
// finally block. No Docker, no k6, no external service.
//
// Safety on the shared lab machine: about one minute, binds to 127.0.0.1 only, uses
// free ports (55436 for PostgreSQL, 3923 for the API). Run it under nice and a
// timeout after `npm run build`:
//
//   timeout --signal=INT --kill-after=30s 150s \
//     nice -n 19 node load/auth-measure.mjs

import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { cpus, setPriority, tmpdir } from 'node:os';
import { join } from 'node:path';
import EmbeddedPostgres from 'embedded-postgres';
import { DataSource } from 'typeorm';
import { hashPassword, verifyPassword } from '../dist/auth/password.js';
import { buildDataSourceOptions } from '../dist/config/database.config.js';
import { CreateTasksTable1765000000000 } from '../dist/migrations/1765000000000-CreateTasksTable.js';
import { CreateAuthAndWorkspaces1765000000001 } from '../dist/migrations/1765000000001-CreateAuthAndWorkspaces.js';

const PG_PORT = 55436;
const API_PORT = 3923;
const API_BASE = `http://127.0.0.1:${API_PORT}`;
const PG_DIRECTORY = join(tmpdir(), 'atlas-core-auth-pg');
const DATABASE = 'atlas_auth_measure';
const PG_PASSWORD = randomUUID();

const PASSWORD = randomUUID();
const DEFAULT_EMAIL = `measure-${Date.now()}@example.test`;
let activeBase = API_BASE;

function argumentValue(name) {
  const argument = process.argv.find((value) => value.startsWith(`${name}=`));

  return argument ? argument.slice(name.length + 1) : null;
}

const HASH_ITERATIONS = 10;
const SEQUENTIAL_LOGINS = 30;
const CONCURRENT_LOGINS = 32;
const CONCURRENCY = 8;
const REFRESH_ITERATIONS = 10;
const REQUEST_TIMEOUT_MS = 15000;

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

function percentile(values, p) {
  if (values.length === 0) {
    return null;
  }

  const sorted = [...values].sort((left, right) => left - right);
  const index = Math.min(
    sorted.length - 1,
    Math.ceil((p / 100) * sorted.length) - 1,
  );

  return sorted[index];
}

function summary(milliseconds) {
  const values = milliseconds.filter((value) => Number.isFinite(value));

  return {
    count: values.length,
    p50: percentile(values, 50),
    p95: percentile(values, 95),
    p99: percentile(values, 99),
    max: values.length > 0 ? Math.max(...values) : null,
    mean:
      values.length > 0
        ? values.reduce((sum, value) => sum + value, 0) / values.length
        : null,
  };
}

function parseMetric(text, name) {
  for (const line of text.split('\n')) {
    if (line.startsWith(`${name} `)) {
      return Number.parseFloat(line.slice(name.length + 1));
    }
  }

  return null;
}

async function readMetric(base, name) {
  const response = await fetch(`${base}/metrics`, {
    signal: AbortSignal.timeout(2000),
  });

  if (!response.ok) {
    return null;
  }

  return parseMetric(await response.text(), name);
}

async function timedRequest(method, path, body, token) {
  const startedAt = process.hrtime.bigint();
  const headers = {};

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const response = await fetch(`${activeBase}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    const text = await response.text();
    const milliseconds =
      Number(process.hrtime.bigint() - startedAt) / 1_000_000;

    return {
      ok: response.ok,
      status: response.status,
      milliseconds,
      body: text ? JSON.parse(text) : null,
    };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      milliseconds: Number(process.hrtime.bigint() - startedAt) / 1_000_000,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

async function measureHashing() {
  const hashTimes = [];
  const verifyTimes = [];

  for (let index = 0; index < HASH_ITERATIONS; index += 1) {
    const start = process.hrtime.bigint();
    const encoded = await hashPassword(PASSWORD);
    hashTimes.push(Number(process.hrtime.bigint() - start) / 1_000_000);

    const verifyStart = process.hrtime.bigint();
    const valid = await verifyPassword(PASSWORD, encoded);
    verifyTimes.push(Number(process.hrtime.bigint() - verifyStart) / 1_000_000);

    if (!valid) {
      throw new Error('A freshly hashed password did not verify.');
    }
  }

  return {
    iterations: HASH_ITERATIONS,
    hashMs: summary(hashTimes),
    verifyMs: summary(verifyTimes),
  };
}

async function measureLogins(email) {
  const sequential = [];

  for (let index = 0; index < SEQUENTIAL_LOGINS; index += 1) {
    const result = await timedRequest('POST', '/auth/login', {
      email,
      password: PASSWORD,
    });

    if (!result.ok) {
      throw new Error(`Sequential login failed with ${result.status}.`);
    }

    sequential.push(result.milliseconds);
  }

  const concurrent = [];
  let cursor = 0;
  const wallStart = process.hrtime.bigint();

  async function worker() {
    while (cursor < CONCURRENT_LOGINS) {
      const index = cursor;
      cursor += 1;
      if (index >= CONCURRENT_LOGINS) {
        return;
      }

      const result = await timedRequest('POST', '/auth/login', {
        email,
        password: PASSWORD,
      });
      concurrent.push(result);
    }
  }

  await Promise.all(
    Array.from({ length: CONCURRENCY }, () => worker()),
  );

  const wallSeconds = Number(process.hrtime.bigint() - wallStart) / 1e9;
  const successful = concurrent.filter((result) => result.ok);
  const failed = concurrent.length - successful.length;

  return {
    sequential: {
      requests: SEQUENTIAL_LOGINS,
      latencyMs: summary(sequential),
    },
    concurrent: {
      requests: CONCURRENT_LOGINS,
      concurrency: CONCURRENCY,
      wallSeconds,
      throughputPerSecond: concurrent.length / wallSeconds,
      errors: failed,
      latencyMs: summary(successful.map((result) => result.milliseconds)),
    },
  };
}

async function measureRefresh(email) {
  const login = await timedRequest('POST', '/auth/login', {
    email,
    password: PASSWORD,
  });

  if (!login.ok) {
    throw new Error(`Login before refresh failed with ${login.status}.`);
  }

  let refreshToken = login.body.refreshToken;
  const latencies = [];

  for (let index = 0; index < REFRESH_ITERATIONS; index += 1) {
    const result = await timedRequest('POST', '/auth/refresh', {
      refreshToken,
    });

    if (!result.ok) {
      throw new Error(`Refresh failed with ${result.status}.`);
    }

    latencies.push(result.milliseconds);
    refreshToken = result.body.refreshToken;
  }

  return {
    iterations: REFRESH_ITERATIONS,
    latencyMs: summary(latencies),
  };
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
      DATABASE_URL: url,
      DATABASE_LOGGING: 'false',
      MIGRATIONS_ON_START: 'false',
      JWT_SECRET: process.env.JWT_SECRET ?? `measure_only_${randomUUID()}`,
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

async function main() {
  // Same intention as `nice -n 19`: this short measurement must never compete
  // with the production sites on the shared lab machine. The child API inherits it.
  try {
    setPriority(0, 19);
  } catch {
    // Not permitted on every platform; the run is still short and bounded.
  }

  const baseUrl = argumentValue('--base-url');
  const email = argumentValue('--email') ?? DEFAULT_EMAIL;
  const skipHashing = process.argv.includes('--skip-hashing');
  let stack = null;
  let base = baseUrl;

  try {
    if (baseUrl) {
      await waitForReady(baseUrl);
    } else {
      stack = await startEphemeralStack();
      base = stack.base;
      await waitForReady(stack.base);
    }

    activeBase = base;

    const cpuBefore = await readMetric(base, 'process_cpu_seconds_total');
    const measuredAt = Date.now();

    const hashing = skipHashing ? null : await measureHashing();

    const registration = await timedRequest('POST', '/auth/register', {
      email,
      password: PASSWORD,
    });

    if (!registration.ok && registration.status !== 409) {
      throw new Error(`Registration failed with ${registration.status}.`);
    }

    const logins = await measureLogins(email);
    const refresh = await measureRefresh(email);

    const wallSeconds = (Date.now() - measuredAt) / 1000;
    const cpuAfter = await readMetric(base, 'process_cpu_seconds_total');
    const rss = await readMetric(base, 'process_resident_memory_bytes');
    const heap = await readMetric(base, 'nodejs_heap_size_used_bytes');

    const cpuSeconds =
      cpuBefore !== null && cpuAfter !== null ? cpuAfter - cpuBefore : null;

    const report = {
      generatedAt: new Date().toISOString(),
      target: base,
      node: process.version,
      platform: `${process.platform} ${process.arch}`,
      cpuCount: cpus().length,
      password: { length: PASSWORD.length },
      argon2: {
        algorithm: 'argon2id',
        memoryKib: Number(process.env.ARGON2_MEMORY_KIB ?? 19456),
        timeCost: Number(process.env.ARGON2_TIME_COST ?? 2),
        parallelism: Number(process.env.ARGON2_PARALLELISM ?? 1),
        source: 'node:crypto (native, libuv threadpool)',
      },
      hashing,
      registrationMs: registration.milliseconds,
      logins,
      refresh,
      wallSeconds,
      process: {
        cpuSeconds,
        cpuFractionOfOneCore:
          cpuSeconds === null || wallSeconds === 0
            ? null
            : cpuSeconds / wallSeconds,
        rssBytes: rss,
        heapUsedBytes: heap,
      },
    };

    await mkdir('mesures', { recursive: true });
    const filename = `mesures/auth-${report.generatedAt.replaceAll(
      ':',
      '-',
    )}.json`;
    await writeFile(filename, `${JSON.stringify(report, null, 2)}\n`);

    console.log('');
    console.log('=== atlas-core auth measurement (week 5) ===');
    console.log(
      `argon2id        m=${report.argon2.memoryKib} KiB, t=${report.argon2.timeCost}, p=${report.argon2.parallelism}`,
    );

    if (hashing) {
      console.log(
        `hash            p50 ${hashing.hashMs.p50.toFixed(2)} ms | p95 ${hashing.hashMs.p95.toFixed(2)} ms | max ${hashing.hashMs.max.toFixed(2)} ms`,
      );
      console.log(
        `verify          p50 ${hashing.verifyMs.p50.toFixed(2)} ms | p95 ${hashing.verifyMs.p95.toFixed(2)} ms | max ${hashing.verifyMs.max.toFixed(2)} ms`,
      );
    } else {
      console.log('hash            measured separately (see container log)');
    }

    console.log(
      `login (seq)     p50 ${logins.sequential.latencyMs.p50.toFixed(2)} ms | p95 ${logins.sequential.latencyMs.p95.toFixed(2)} ms | p99 ${logins.sequential.latencyMs.p99.toFixed(2)} ms`,
    );
    console.log(
      `login (conc)    ${logins.concurrent.throughputPerSecond.toFixed(2)} req/s | p50 ${logins.concurrent.latencyMs.p50.toFixed(2)} ms | p95 ${logins.concurrent.latencyMs.p95.toFixed(2)} ms | errors ${logins.concurrent.errors}`,
    );
    console.log(
      `refresh         p50 ${refresh.latencyMs.p50.toFixed(2)} ms | p95 ${refresh.latencyMs.p95.toFixed(2)} ms`,
    );
    console.log(
      `cpu             ${report.process.cpuFractionOfOneCore === null ? 'n/a' : `${(report.process.cpuFractionOfOneCore * 100).toFixed(1)} % of one core`}`,
    );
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
