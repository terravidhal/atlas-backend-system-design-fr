#!/bin/sh
# Week 4 knee measurement inside the real container limits.
#
# This script is the containerized path. It replays the same 40 / 80 / 160 req/s
# tiers against the final authenticated API and the database running in Docker
# with `--cpus 2 --memory 2g`.
#
# Docker is not usable on the machine that produced this repository, so
# this script has NOT been executed there. Run it with sudo (or with Docker
# access) on the shared machine de labo:
#
#   sudo sh load/knee-container.sh
#
# It uses its own Compose project (atlas-core-knee), its own ports
# (127.0.0.1:3001 and 55440), creates an account and a workspace through the
# real routes, seeds 500 tasks in that workspace, samples `docker stats` and the
# PostgreSQL connection count, drives the load, and removes the containers and
# the volume in a trap — even on failure. Nothing is pushed and no secret is
# written.
#
# Prerequisites on the host:
#   - Docker with the Compose plugin;
#   - Node.js 24 and this repository's dependencies (`npm ci`);
#   - a fresh build (`npm run build`), because the runner imports `dist/`.
set -eu

if [ -f .env ]; then
  set -a
  . ./.env
  set +a
fi

: "${POSTGRES_PASSWORD:?set POSTGRES_PASSWORD in .env (see .env.example)}"

PROJECT=atlas-core-knee
COMPOSE_FILE=compose.knee.yaml
API_URL=http://127.0.0.1:3001
DB_URL="postgres://atlas:${POSTGRES_PASSWORD}@127.0.0.1:55440/atlas?application_name=atlas-runner"
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
STATS_LOG="mesures/knee-docker-stats-${STAMP}.log"
SAMPLER_PID=

compose() {
  docker compose -p "$PROJECT" -f "$COMPOSE_FILE" "$@"
}

cleanup() {
  if [ -n "$SAMPLER_PID" ]; then
    kill "$SAMPLER_PID" 2>/dev/null || true
    wait "$SAMPLER_PID" 2>/dev/null || true
  fi

  echo "Removing the measurement stack (containers and volume)."
  compose down -v --remove-orphans >/dev/null 2>&1 || true
}

trap cleanup EXIT INT TERM

if ! command -v docker >/dev/null 2>&1; then
  echo "docker is not available; this script must be run on a Docker host." >&2
  exit 1
fi

if [ ! -f dist/config/database.config.js ]; then
  echo "dist/ is missing. Run 'npm ci && npm run build' first." >&2
  exit 1
fi

mkdir -p mesures

echo "Starting the limited stack ($PROJECT) on 127.0.0.1:3001 and 55440."
compose up -d --build --wait

echo "Sampling docker stats and PostgreSQL connections into $STATS_LOG."
(
  while true; do
    docker stats --no-stream --format '{{.Name}} {{.CPUPerc}} {{.MemUsage}}' |
      grep "^${PROJECT}-" || true
    compose exec -T db psql -U atlas -d atlas -At -c "
      SELECT extract(epoch FROM now())::numeric(14,3) AS at,
             coalesce(state, 'unknown') AS state,
             application_name,
             count(*)
      FROM pg_stat_activity
      WHERE datname = current_database()
      GROUP BY state, application_name
      ORDER BY state, application_name;
    " || true
    sleep 1
  done
) >"$STATS_LOG" 2>&1 &
SAMPLER_PID=$!

echo "Driving 40 / 80 / 160 req/s for 20 s each (plus an 8 s warm-up)."
timeout --signal=INT --kill-after=30s 150s \
  nice -n 19 node load/knee-final-runner.mjs \
  --base-url="$API_URL" \
  --database-url="$DB_URL" \
  --rates=40,80,160 \
  --duration=20 \
  --warmup=8

echo "Done. JSON is in mesures/knee-final-*.json; container CPU (API and DB) and connections are in $STATS_LOG."
echo "The trap now removes the stack."
