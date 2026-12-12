#!/bin/sh
# End-to-end verification of the docker compose deployment.
#
# What it proves, in one short run:
#   1. the image builds and the API starts behind its healthcheck;
#   2. migrations are applied at startup (MIGRATIONS_ON_START=true);
#   3. the authenticated client path works (register, login, workspace, task);
#   4. the latest migration can be reverted and re-applied (rollback).
#
# Docker is not available in the environment that wrote this file, so this
# script has NOT been executed there. On the shared machine de labo, run it with sudo with
# its own ports and project name:
#
#   POSTGRES_PORT_LOCAL=55445 PORT_LOCAL=3100 sudo sh scripts/compose-smoke.sh
#
# It always removes its containers and volume in a trap.
set -eu

PROJECT=atlas-core-smoke
COMPOSE_FILE=compose.yaml
POSTGRES_PORT_LOCAL=${POSTGRES_PORT_LOCAL:-55445}
PORT_LOCAL=${PORT_LOCAL:-3100}
export POSTGRES_PORT_LOCAL PORT_LOCAL

COMPOSE="docker compose -p $PROJECT -f $COMPOSE_FILE"

cleanup() {
  echo "Removing the smoke stack (containers and volume)."
  $COMPOSE down -v --remove-orphans >/dev/null 2>&1 || true
}

trap cleanup EXIT INT TERM

if ! command -v docker >/dev/null 2>&1; then
  echo "docker is not available. This script must run on a Docker host." >&2
  echo "On the shared machine de labo, run it with sudo:" >&2
  echo "  POSTGRES_PORT_LOCAL=55445 PORT_LOCAL=3100 sudo sh scripts/compose-smoke.sh" >&2
  exit 1
fi

echo "Building and starting $PROJECT on 127.0.0.1:$PORT_LOCAL and 127.0.0.1:$POSTGRES_PORT_LOCAL."
$COMPOSE up -d --build --wait --wait-timeout 180

echo "Checking that the API is ready."
curl -fsS "http://127.0.0.1:$PORT_LOCAL/health/ready" >/dev/null

echo "Checking that both migrations were applied at startup."
MIGRATIONS=$($COMPOSE exec -T db psql -U atlas -d atlas -At -c \
  "SELECT count(*) FROM migrations")
if [ "$MIGRATIONS" != "2" ]; then
  echo "Expected 2 applied migrations, found $MIGRATIONS." >&2
  exit 1
fi
echo "Migrations applied: $MIGRATIONS."

echo "Running the authenticated HTTP smoke test."
node scripts/smoke-http.mjs "http://127.0.0.1:$PORT_LOCAL"

echo "Reverting the latest migration (rollback)."
$COMPOSE run --rm --no-deps --entrypoint node api \
  ./node_modules/typeorm/cli.js migration:revert -d dist/config/data-source.js

MIGRATIONS=$($COMPOSE exec -T db psql -U atlas -d atlas -At -c \
  "SELECT count(*) FROM migrations")
USERS_MISSING=$($COMPOSE exec -T db psql -U atlas -d atlas -At -c \
  "SELECT to_regclass('public.users') IS NULL")

if [ "$MIGRATIONS" != "1" ] || [ "$USERS_MISSING" != "t" ]; then
  echo "Rollback check failed (migrations=$MIGRATIONS, users_missing=$USERS_MISSING)." >&2
  exit 1
fi
echo "Rollback check passed: 1 migration left and the users table is gone."

echo "Re-applying migrations."
$COMPOSE run --rm --no-deps --entrypoint node api \
  ./node_modules/typeorm/cli.js migration:run -d dist/config/data-source.js

MIGRATIONS=$($COMPOSE exec -T db psql -U atlas -d atlas -At -c \
  "SELECT count(*) FROM migrations")
USERS_PRESENT=$($COMPOSE exec -T db psql -U atlas -d atlas -At -c \
  "SELECT to_regclass('public.users') IS NOT NULL")

if [ "$MIGRATIONS" != "2" ] || [ "$USERS_PRESENT" != "t" ]; then
  echo "Re-apply check failed (migrations=$MIGRATIONS, users_present=$USERS_PRESENT)." >&2
  exit 1
fi

curl -fsS "http://127.0.0.1:$PORT_LOCAL/health/ready" >/dev/null
echo "Deployment verified end to end. The trap now removes the stack."
