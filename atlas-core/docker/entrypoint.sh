#!/bin/sh
# Production image entrypoint.
#
# 1. Apply migrations when MIGRATIONS_ON_START is true.
# 2. Replace the shell with the Node process: shutdown signals (SIGTERM) reach
#    Nest directly, so it can close its connections cleanly.
set -eu

if [ "${MIGRATIONS_ON_START:-true}" = "true" ]; then
  echo "[entrypoint] Applying migrations..."
  node ./node_modules/typeorm/cli.js migration:run -d dist/config/data-source.js
  echo "[entrypoint] Migrations are up to date."
fi

exec node dist/main.js
