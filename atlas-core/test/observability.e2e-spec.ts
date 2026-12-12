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

describe('Observability (e2e)', () => {
  let app: INestApplication;
  let database: TestDatabase;
  let accessToken: string;
  let workspaceId: string;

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

  beforeEach(async () => {
    await resetDatabase(database);

    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'observer@example.test', password: PASSWORD })
      .expect(201);

    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'observer@example.test', password: PASSWORD })
      .expect(200);
    accessToken = login.body.accessToken as string;

    const workspace = await request(app.getHttpServer())
      .post('/workspaces')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: 'Observability' })
      .expect(201);
    workspaceId = workspace.body.id as string;
  });

  it('exposes Prometheus metrics with a matched route label', async () => {
    await request(app.getHttpServer()).get('/health').expect(200);

    const response = await request(app.getHttpServer())
      .get('/metrics')
      .expect(200);

    expect(response.headers['content-type']).toMatch(
      /text\/plain; version=0\.0\.4/,
    );
    expect(response.text).toContain(
      'http_requests_total{method="GET",route="/health",status="200"}',
    );
    expect(response.text).toContain('http_requests_in_flight');
    expect(response.text).toContain('process_resident_memory_bytes');
  });

  it('labels parameterized routes with the route template, not the id', async () => {
    const created = await request(app.getHttpServer())
      .post(`/workspaces/${workspaceId}/tasks`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ title: 'Trace me' })
      .expect(201);

    await request(app.getHttpServer())
      .get(`/workspaces/${workspaceId}/tasks/${created.body.id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    const metrics = await request(app.getHttpServer())
      .get('/metrics')
      .expect(200);

    expect(metrics.text).toContain(
      'route="/workspaces/:workspaceId/tasks/:id"',
    );
    expect(metrics.text).not.toContain(created.body.id);
  });

  it('propagates a valid traceparent and starts a span', async () => {
    const traceId = '4bf92f3577b34da6a3ce929d0e0e4736';
    const parentSpanId = '00f067aa0ba902b7';

    const response = await request(app.getHttpServer())
      .get('/health')
      .set('traceparent', `00-${traceId}-${parentSpanId}-01`)
      .expect(200);

    expect(response.headers.traceparent).toMatch(
      new RegExp(`^00-${traceId}-[0-9a-f]{16}-01$`),
    );
  });

  it('starts a fresh trace when traceparent is malformed', async () => {
    const response = await request(app.getHttpServer())
      .get('/health')
      .set('traceparent', 'broken')
      .expect(200);

    expect(response.headers.traceparent).toMatch(
      /^00-[0-9a-f]{32}-[0-9a-f]{16}-01$/,
    );
  });
});
