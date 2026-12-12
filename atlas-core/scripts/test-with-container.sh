#!/bin/sh
# Run the integration tests against a throwaway PostgreSQL container.
#
# Safety on the shared lab machine:
# - the container binds to 127.0.0.1:55433 only;
# - compose.test.yaml sets --cpus 2 and --memory 2g (mem_limit / memswap_limit);
# - the tests run with `nice` so production keeps priority;
# - the whole run is capped by `timeout`;
# - the container is always removed at the end, even on failure.
#
# Usage: sh scripts/test-with-container.sh
set -eu

if [ -f .env ]; then
  set -a
  . ./.env
  set +a
fi

: "${POSTGRES_PASSWORD:?set POSTGRES_PASSWORD in .env (see .env.example)}"

COMPOSE="docker compose -p atlas-core-test -f compose.test.yaml"

cleanup() {
  $COMPOSE down -v --remove-orphans >/dev/null 2>&1 || true
}

trap cleanup EXIT INT TERM

$COMPOSE up -d --wait

export TEST_DATABASE_URL="postgres://atlas:${POSTGRES_PASSWORD}@127.0.0.1:55433/atlas_test"
timeout --signal=INT --kill-after=30s 300s nice -n 19 npm run test:integration
