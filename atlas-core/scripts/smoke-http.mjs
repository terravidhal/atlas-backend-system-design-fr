// End-to-end HTTP smoke test for a running instance.
//
// Why this exists: `docker compose up` can look healthy while the real client
// path is broken. This script walks the whole authenticated path — register,
// login, workspace, task, update, delete — and fails on the first unexpected
// status. It is used by scripts/compose-smoke.sh and can be run by hand:
//
//   node scripts/smoke-http.mjs http://127.0.0.1:3000
//
// It generates a throwaway account and never prints a token or a password.

import { randomUUID } from 'node:crypto';

const base = (process.argv[2] ?? 'http://127.0.0.1:3000').replace(/\/$/, '');
const suffix = `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
const email = `smoke-${suffix}@example.test`;
const password = randomUUID();

let failures = 0;

async function call(method, path, { body, token, expected } = {}) {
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
  const data = text ? JSON.parse(text) : null;

  if (expected !== undefined && response.status !== expected) {
    failures += 1;
    console.error(
      `FAIL ${method} ${path}: expected ${expected}, received ${response.status} ${text}`,
    );
  } else {
    console.log(
      `ok   ${method} ${path} -> ${response.status}`,
    );
  }

  return { status: response.status, data };
}

const health = await call('GET', '/health', { expected: 200 });
if (health.data?.status !== 'ok') {
  failures += 1;
  console.error('FAIL /health did not return status "ok"');
}

const readiness = await call('GET', '/health/ready', { expected: 200 });
if (readiness.data?.database !== 'ok') {
  failures += 1;
  console.error('FAIL /health/ready did not report the database as ok');
}

await call('POST', '/auth/register', {
  body: { email, password },
  expected: 201,
});

const login = await call('POST', '/auth/login', {
  body: { email, password },
  expected: 200,
});
const token = login.data?.accessToken;

if (typeof token !== 'string' || token.length === 0) {
  console.error('FAIL login did not return an access token');
  process.exit(1);
}

await call('GET', '/auth/me', { token, expected: 200 });

const workspace = await call('POST', '/workspaces', {
  token,
  body: { name: 'Compose smoke' },
  expected: 201,
});
const workspaceId = workspace.data?.id;

if (typeof workspaceId !== 'string') {
  console.error('FAIL workspace creation did not return an id');
  process.exit(1);
}

const task = await call('POST', `/workspaces/${workspaceId}/tasks`, {
  token,
  body: { title: 'Compose smoke task', description: 'End-to-end check.' },
  expected: 201,
});
const taskId = task.data?.id;

if (typeof taskId !== 'string') {
  console.error('FAIL task creation did not return an id');
  process.exit(1);
}

await call('GET', `/workspaces/${workspaceId}/tasks?page=1&limit=20`, {
  token,
  expected: 200,
});

await call('GET', `/workspaces/${workspaceId}/tasks/${taskId}`, {
  token,
  expected: 200,
});

await call('PATCH', `/workspaces/${workspaceId}/tasks/${taskId}`, {
  token,
  body: { status: 'done' },
  expected: 200,
});

await call('DELETE', `/workspaces/${workspaceId}/tasks/${taskId}`, {
  token,
  expected: 204,
});

await call('GET', `/workspaces/${workspaceId}/tasks/${taskId}`, {
  token,
  expected: 404,
});

if (failures > 0) {
  console.error(`\nSmoke test failed with ${failures} unexpected result(s).`);
  process.exit(1);
}

console.log('\nSmoke test passed.');
