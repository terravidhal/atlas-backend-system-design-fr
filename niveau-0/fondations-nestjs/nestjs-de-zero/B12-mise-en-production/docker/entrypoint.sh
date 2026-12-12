#!/bin/sh
# Entrypoint de l'image de production.
#
# 1. Applique les migrations si MIGRATIONS_AU_DEMARRAGE vaut true.
# 2. Remplace le shell par le processus Node : les signaux d'arrêt (SIGTERM)
#    arrivent directement à Nest, qui peut fermer proprement ses connexions.
set -eu

if [ "${MIGRATIONS_AU_DEMARRAGE:-true}" = "true" ]; then
  echo "[entrypoint] Application des migrations..."
  node ./node_modules/typeorm/cli.js migration:run -d dist/config/data-source.js
  echo "[entrypoint] Migrations à jour."
fi

exec node dist/main.js
