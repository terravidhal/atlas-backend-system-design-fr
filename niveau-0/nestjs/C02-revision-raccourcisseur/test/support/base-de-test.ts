import { randomUUID } from 'node:crypto';
import { rm } from 'node:fs/promises';
import EmbeddedPostgres from 'embedded-postgres';
import { DataSource } from 'typeorm';
import { construireOptionsBase } from '../../src/config/database.config.js';

export interface BaseDeTest {
  pg: EmbeddedPostgres;
  dataSource: DataSource;
  url: string;
}

const MOT_DE_PASSE = randomUUID();
const DOSSIER = './.pgdata-test';
const PORT = 55432;
const NOM_BASE = 'raccourcisseur_test';

// Démarre un vrai PostgreSQL local avec embedded-postgres.
// On utilise un port différent du port de développement pour ne pas entrer en
// conflit avec une base déjà lancée sur 5432.
export async function demarrerBaseDeTest(): Promise<BaseDeTest> {
  await rm(DOSSIER, { recursive: true, force: true });

  const pg = new EmbeddedPostgres({
    databaseDir: DOSSIER,
    user: 'raccourcisseur',
    password: MOT_DE_PASSE,
    port: PORT,
    persistent: false,
    autoRehydrateSymlinks: true,
    onLog: () => undefined,
  });

  await pg.initialise();
  await pg.start();
  await pg.createDatabase(NOM_BASE);

  const url = `postgres://raccourcisseur:${MOT_DE_PASSE}@localhost:${PORT}/${NOM_BASE}`;
  process.env.DATABASE_URL = url;

  const dataSource = new DataSource(
    construireOptionsBase({ url, logging: false }),
  );
  await dataSource.initialize();
  await dataSource.runMigrations();

  return { pg, dataSource, url };
}

export async function arreterBaseDeTest(base: BaseDeTest): Promise<void> {
  await base.dataSource.destroy();
  await base.pg.stop();
  await rm(DOSSIER, { recursive: true, force: true });
}
