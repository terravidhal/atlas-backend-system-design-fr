import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApplication } from '../src/config/application.js';
import {
  resetDatabase,
  startTestDatabase,
  stopTestDatabase,
} from './support/test-database.js';
import type { TestDatabase } from './support/test-database.js';

const PASSWORD = 'correct horse battery staple';

// Step 1, brick 1: prove the API carries no session state in one process.
//
// Two NestJS applications share the same PostgreSQL and the same JWT secret,
// exactly like two containers behind the load balancer. A session created on
// A must be usable on B: an access token verifies by signature (no lookup in
// A's memory) and a refresh token is an opaque row in the shared database.
describe('Stateless sessions across two instances (e2e)', () => {
  let instanceA: INestApplication;
  let instanceB: INestApplication;
  let database: TestDatabase;

  async function buildInstance(): Promise<INestApplication> {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    const app = moduleRef.createNestApplication();
    configureApplication(app);
    await app.init();

    return app;
  }

  beforeAll(async () => {
    database = await startTestDatabase();
    instanceA = await buildInstance();
    instanceB = await buildInstance();
  });

  afterAll(async () => {
    await instanceA.close();
    await instanceB.close();
    await stopTestDatabase(database);
  });

  beforeEach(async () => {
    await resetDatabase(database);
  });

  it('logs in on A, then reads and refreshes on B', async () => {
    await request(instanceA.getHttpServer())
      .post('/auth/register')
      .send({ email: 'cross@example.test', password: PASSWORD })
      .expect(201);

    const login = await request(instanceA.getHttpServer())
      .post('/auth/login')
      .send({ email: 'cross@example.test', password: PASSWORD })
      .expect(200);

    // The access token minted by A is accepted by B without any shared memory.
    const me = await request(instanceB.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .expect(200);

    expect(me.body).toMatchObject({ email: 'cross@example.test' });

    // The refresh token is a row in PostgreSQL, so B can rotate it.
    const refreshed = await request(instanceB.getHttpServer())
      .post('/auth/refresh')
      .send({ refreshToken: login.body.refreshToken })
      .expect(200);

    expect(refreshed.body.accessToken).not.toBe(login.body.accessToken);
    expect(refreshed.body.refreshToken).not.toBe(login.body.refreshToken);

    // The pair rotated by B is usable by A, in the other direction.
    await request(instanceA.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${refreshed.body.accessToken}`)
      .expect(200);
  });

  it('creates a workspace on A and reads it on B', async () => {
    await request(instanceA.getHttpServer())
      .post('/auth/register')
      .send({ email: 'workspace@example.test', password: PASSWORD })
      .expect(201);

    const login = await request(instanceA.getHttpServer())
      .post('/auth/login')
      .send({ email: 'workspace@example.test', password: PASSWORD })
      .expect(200);

    const workspace = await request(instanceA.getHttpServer())
      .post('/workspaces')
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .send({ name: 'Cross instance' })
      .expect(201);

    const rows = await request(instanceB.getHttpServer())
      .get('/workspaces')
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .expect(200);

    expect(
      rows.body.map((row: { id: string }) => row.id),
    ).toContain(workspace.body.id);
  });
});
