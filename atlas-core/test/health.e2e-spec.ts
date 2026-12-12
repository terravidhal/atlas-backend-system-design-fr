import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApplication } from '../src/config/application.js';
import { LifecycleService } from '../src/lifecycle/lifecycle.service.js';
import {
  startTestDatabase,
  stopTestDatabase,
} from './support/test-database.js';
import type { TestDatabase } from './support/test-database.js';

describe('Health (e2e)', () => {
  let app: INestApplication;
  let database: TestDatabase;

  beforeAll(async () => {
    database = await startTestDatabase();

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApplication(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    await stopTestDatabase(database);
  });

  it('answers the liveness probe without touching the database', async () => {
    const response = await request(app.getHttpServer())
      .get('/health')
      .expect(200);

    expect(response.body).toEqual({ status: 'ok' });
  });

  it('answers the readiness probe when the database responds', async () => {
    const response = await request(app.getHttpServer())
      .get('/health/ready')
      .expect(200);

    expect(response.body).toEqual({ status: 'ok', database: 'ok' });
  });

  // Keep this test last: draining is one-way on a real instance.
  it('turns readiness to 503 while draining and keeps liveness at 200', async () => {
    const lifecycle = app.get(LifecycleService);
    lifecycle.startDraining();

    await request(app.getHttpServer()).get('/health/ready').expect(503);
    await request(app.getHttpServer()).get('/health').expect(200);
  });
});
