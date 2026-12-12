#!/bin/sh
# Week 5 auth measurement inside the real container limits.
#
# The host measurement (load/auth-measure.mjs) has no cgroup limit. This script
# replays the same hash and login measurement against the API and PostgreSQL
# running in Docker with `--cpus 2 --memory 2g`.
#
# Docker is not usable on the machine that produced this repository, so
# this script has NOT been executed there. Run it with sudo (or with Docker
# access) on the shared lab machine:
#
#   sudo sh load/auth-container.sh
#
# It uses the isolated stack from compose.knee.yaml (127.0.0.1:3001 and 55440),
# measures Argon2id inside the API container, measures login/refresh latency
# from the host, and removes the containers and volume in a trap.
#
# Prerequisites:
#   - Docker with the Compose plugin;
#   - Node.js 24 and this repository's dependencies (`npm ci`);
#   - a fresh build (`npm run build`), because the runner imports `dist/`;
#   - a `.env` created from `.env.example` (POSTGRES_PASSWORD, JWT_SECRET).
set -eu

PROJECT=atlas-core-knee
COMPOSE_FILE=compose.knee.yaml
API_URL=http://127.0.0.1:3001
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
HASH_LOG="mesures/auth-container-hash-${STAMP}.json"

compose() {
  docker compose -p "$PROJECT" -f "$COMPOSE_FILE" "$@"
}

cleanup() {
  echo "Removing the measurement stack (containers and volume)."
  compose down -v --remove-orphans >/dev/null 2>&1 || true
}

trap cleanup EXIT INT TERM

if ! command -v docker >/dev/null 2>&1; then
  echo "docker is not available; this script must be run on a Docker host." >&2
  exit 1
fi

if [ ! -f dist/auth/password.js ]; then
  echo "dist/ is missing. Run 'npm ci && npm run build' first." >&2
  exit 1
fi

mkdir -p mesures

echo "Starting the limited stack ($PROJECT) on 127.0.0.1:3001 and 55440."
compose up -d --build --wait

echo "Measuring Argon2id inside the API container (2 CPUs, 2 GiB) -> $HASH_LOG"
compose exec -T api node --input-type=module - >"$HASH_LOG" <<'JS'
import { argon2Sync, randomBytes } from 'node:crypto';

const iterations = 10;
const times = [];

for (let index = 0; index < iterations; index += 1) {
  const start = process.hrtime.bigint();
  argon2Sync('argon2id', {
    message: Buffer.from('measurement-password-2026', 'utf8'),
    nonce: randomBytes(16),
    parallelism: 1,
    tagLength: 32,
    memory: 19456,
    passes: 2,
  });
  times.push(Number(process.hrtime.bigint() - start) / 1_000_000);
}

times.sort((left, right) => left - right);

const at = (p) => times[Math.min(times.length - 1, Math.ceil((p / 100) * times.length) - 1)];

process.stdout.write(
  `${JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      source: 'inside atlas-core-knee api container',
      argon2: { algorithm: 'argon2id', memoryKib: 19456, timeCost: 2, parallelism: 1 },
      iterations,
      hashMs: {
        p50: at(50),
        p95: at(95),
        max: times.at(-1),
        mean: times.reduce((sum, value) => sum + value, 0) / times.length,
      },
    },
    null,
    2,
  )}\n`,
);
JS

echo "Measuring login and refresh latency against the container API."
timeout --signal=INT --kill-after=30s 150s \
  node load/auth-measure.mjs \
  --base-url="$API_URL" \
  --skip-hashing \
  --email="measure-${STAMP}@example.test"

echo "Done. JSON is in mesures/auth-*.json and mesures/auth-container-hash-*.json."
echo "The trap now removes the stack."
