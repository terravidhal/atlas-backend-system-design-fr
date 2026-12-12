import { randomUUID } from 'node:crypto';
import { rm } from 'node:fs/promises';
import EmbeddedPostgres from 'embedded-postgres';
import { DataSource } from 'typeorm';
import { CreateTasksTable1765000000000 } from '../../migrations/1765000000000-CreateTasksTable.js';
import { CreateAuthAndWorkspaces1765000000001 } from '../../migrations/1765000000001-CreateAuthAndWorkspaces.js';
import { buildDataSourceOptions } from '../../src/config/database.config.js';

export interface TestDatabase {
  pg?: EmbeddedPostgres;
  dataSource: DataSource;
  url: string;
}

const DIRECTORY = './.pgdata-test';
const PORT = 55434;
const DATABASE = 'atlas_test';
const PASSWORD = randomUUID();
const MIGRATIONS = [
  CreateTasksTable1765000000000,
  CreateAuthAndWorkspaces1765000000001,
];

// Start a real PostgreSQL for the tests.
//
// Priority:
// 1. TEST_DATABASE_URL: a container started from compose.test.yaml, preferred
//    for reproducible CI and for the shared lab machine.
// 2. embedded-postgres on port 55434: fallback for a machine without Docker.
//
// In both cases the real migrations are applied, so a schema mistake is caught.
export async function startTestDatabase(): Promise<TestDatabase> {
  const existingUrl = process.env.TEST_DATABASE_URL?.trim();

  if (existingUrl) {
    const dataSource = new DataSource(
      buildDataSourceOptions({ url: existingUrl, logging: false }, MIGRATIONS),
    );
    await dataSource.initialize();
    await dataSource.runMigrations();

    process.env.DATABASE_URL = existingUrl;

    return { dataSource, url: existingUrl };
  }

  await rm(DIRECTORY, { recursive: true, force: true });

  const pg = new EmbeddedPostgres({
    databaseDir: DIRECTORY,
    user: 'atlas',
    password: PASSWORD,
    port: PORT,
    persistent: false,
    autoRehydrateSymlinks: true,
    onLog: () => undefined,
  });

  await pg.initialise();
  await pg.start();
  await pg.createDatabase(DATABASE);

  const url = `postgres://atlas:${PASSWORD}@localhost:${PORT}/${DATABASE}`;
  process.env.DATABASE_URL = url;

  const dataSource = new DataSource(
    buildDataSourceOptions({ url, logging: false }, MIGRATIONS),
  );
  await dataSource.initialize();
  await dataSource.runMigrations();

  return { pg, dataSource, url };
}

export async function resetTasks(database: TestDatabase): Promise<void> {
  await database.dataSource.query('TRUNCATE TABLE "tasks"');
}

// Clean every table that carries state between tests. CASCADE follows the
// foreign keys; the order is chosen for readability, not necessity.
export async function resetDatabase(database: TestDatabase): Promise<void> {
  await database.dataSource.query(
    'TRUNCATE TABLE "refresh_tokens", "workspace_members", "tasks", "workspaces", "users" CASCADE',
  );
}

export async function stopTestDatabase(
  database: TestDatabase,
): Promise<void> {
  await database.dataSource.destroy();

  if (database.pg) {
    await database.pg.stop();
    await rm(DIRECTORY, { recursive: true, force: true });
  }
}
