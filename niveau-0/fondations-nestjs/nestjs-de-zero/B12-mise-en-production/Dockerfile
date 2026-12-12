# syntax=docker/dockerfile:1

# Image de construction. Elle contient les outils de compilation et toutes les
# dépendances, y compris celles de développement.
FROM node:24.22.1-bookworm-slim AS construction

WORKDIR /app

# Les dépendances sont copiées seules pour profiter du cache Docker : tant que
# package.json et package-lock.json ne changent pas, `npm ci` n'est pas rejoué.
COPY package.json package-lock.json ./
RUN npm ci

# Le code et les configurations servent à compiler l'application et les
# migrations. `npm run build` compile `src/` puis `migrations/`.
COPY tsconfig.json tsconfig.build.json tsconfig.migrations.json nest-cli.json ./
COPY src ./src
COPY migrations ./migrations
RUN npm run build

# Image finale. Elle ne contient ni TypeScript, ni la CLI NestJS, ni les
# dépendances de test : seulement Node, les dépendances de production et le
# JavaScript compilé.
FROM node:24.22.1-bookworm-slim AS production

# Une application de production ne doit pas dépendre de NODE_ENV pour se
# comporter correctement. On le fixe dans l'image, et docker compose peut
# fournir les autres variables.
ENV NODE_ENV=production

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Les deux dossiers compilés viennent de l'étape de construction. Les migrations
# compilées permettent à l'entrypoint de les appliquer sans `tsx`.
COPY --from=construction /app/dist ./dist
COPY docker ./docker

# Node écoute sur un port non privilégié : le conteneur n'a pas besoin de privilèges élevés.
EXPOSE 3000
USER node

# Docker interroge cette route de disponibilité. Elle vérifie aussi PostgreSQL :
# une instance qui ne peut pas lire la base est retirée du trafic.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD ["node", "docker/healthcheck.mjs"]

# L'entrypoint applique les migrations puis lance l'application. Le shell est
# explicite : le fichier est exécuté même sans bit exécutable.
ENTRYPOINT ["sh", "docker/entrypoint.sh"]
