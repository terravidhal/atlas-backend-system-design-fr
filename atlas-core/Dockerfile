# syntax=docker/dockerfile:1

# Build image. It contains the compiler toolchain and every dependency,
# including development ones.
FROM node:24.22.1-bookworm-slim AS build

WORKDIR /app

# Dependencies are copied alone to use the Docker cache: while package.json and
# package-lock.json do not change, `npm ci` is not re-run.
COPY package.json package-lock.json ./
RUN npm ci

# The code and configs are used to compile the application and the migrations.
# `npm run build` compiles `src/`, then `migrations/`.
COPY tsconfig.json tsconfig.build.json tsconfig.migrations.json nest-cli.json ./
COPY src ./src
COPY migrations ./migrations
RUN npm run build

# Final image. It contains neither TypeScript, nor the Nest CLI, nor test
# dependencies: only Node, production dependencies and compiled JavaScript.
FROM node:24.22.1-bookworm-slim AS production

# Debian security fixes published after the base image was built.
RUN apt-get update && apt-get upgrade -y --no-install-recommends && rm -rf /var/lib/apt/lists/*

# A production application must not depend on NODE_ENV to behave correctly.
# It is fixed in the image, and docker compose may provide the other variables.
ENV NODE_ENV=production

WORKDIR /app

COPY package.json package-lock.json ./
# npm is only needed to install the dependencies: removing it leaves its own
# bundled packages (and their security advisories) out of the running image.
RUN npm ci --omit=dev && npm cache clean --force \n  && rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \n     /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack

# Both compiled directories come from the build stage. Compiled migrations let
# the entrypoint apply them without `tsx`.
COPY --from=build /app/dist ./dist
COPY docker ./docker

# Node listens on a non-privileged port: the container does not need privileged access.
EXPOSE 3000
USER node

# Docker calls this readiness route. It also checks PostgreSQL: an instance
# that cannot read the database is removed from traffic.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD ["node", "docker/healthcheck.mjs"]

# The entrypoint applies migrations, then starts the application. The shell is
# explicit so the file runs even without the executable bit.
ENTRYPOINT ["sh", "docker/entrypoint.sh"]
