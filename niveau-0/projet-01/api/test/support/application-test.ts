import { readFileSync } from 'node:fs';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PGlite } from '@electric-sql/pglite';
import { AppModule } from '../../src/app.module.js';
import { configurerApplication } from '../../src/app.setup.js';
import { SQL_CLIENT } from '../../src/database/sql-client.js';
import { PgliteSqlClient } from './pglite-sql.client.js';

const MIGRATION = readFileSync(
  new URL('../../migrations/0001-init.sql', import.meta.url),
  'utf8',
);

export interface ApplicationTest {
  app: INestApplication;
  db: PGlite;
}

export async function creerApplicationTest(): Promise<ApplicationTest> {
  const db = new PGlite();
  await db.exec(MIGRATION);

  const moduleFixture = await Test.createTestingModule({
    imports: [AppModule],
  })
    .overrideProvider(SQL_CLIENT)
    .useValue(new PgliteSqlClient(db))
    .compile();

  const app = moduleFixture.createNestApplication({
    bodyParser: false,
  });
  configurerApplication(app);
  await app.init();

  return { app, db };
}
