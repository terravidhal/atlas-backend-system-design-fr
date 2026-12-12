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

// End-to-end tests: the real Nest application, the real guards, the real
// validation pipe, the real exception filter and a real PostgreSQL. They check
// the HTTP contract exactly as a client sees it, including authentication.
describe('Tasks (e2e)', () => {
  let app: INestApplication;
  let database: TestDatabase;
  let accessToken: string;
  let workspaceId: string;

  async function register(email: string): Promise<void> {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email, password: PASSWORD })
      .expect(201);
  }

  async function login(email: string): Promise<string> {
    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, password: PASSWORD })
      .expect(200);

    return response.body.accessToken as string;
  }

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
    await register('owner@example.test');
    accessToken = await login('owner@example.test');

    const workspace = await request(app.getHttpServer())
      .post('/workspaces')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: 'Product' })
      .expect(201);

    workspaceId = workspace.body.id as string;
  });

  function tasks() {
    return `/workspaces/${workspaceId}/tasks`;
  }

  it('creates a task and returns 201', async () => {
    const response = await request(app.getHttpServer())
      .post(tasks())
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ title: '  First task  ', description: '  A description  ' })
      .expect(201);

    expect(response.body).toMatchObject({
      workspaceId,
      title: 'First task',
      description: 'A description',
      status: 'todo',
    });
    expect(response.body.id).toBeDefined();
    expect(response.body.createdAt).toBeDefined();
  });

  it('returns a problem+json 400 for an invalid title', async () => {
    const response = await request(app.getHttpServer())
      .post(tasks())
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ title: '   ' })
      .expect(400);

    expect(response.headers['content-type']).toMatch(
      /application\/problem\+json/,
    );
    expect(response.body).toMatchObject({
      title: 'Bad Request',
      status: 400,
      instance: tasks(),
    });
    expect(Array.isArray(response.body.errors)).toBe(true);
    expect(response.body.errors.length).toBeGreaterThan(0);
  });

  it('rejects an unknown field', async () => {
    const response = await request(app.getHttpServer())
      .post(tasks())
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ title: 'Task', unknown: true })
      .expect(400);

    expect(response.body.errors.join(' ')).toMatch(/unknown/i);
  });

  it('lists tasks with pagination metadata', async () => {
    await request(app.getHttpServer())
      .post(tasks())
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ title: 'One' })
      .expect(201);
    await request(app.getHttpServer())
      .post(tasks())
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ title: 'Two' })
      .expect(201);

    const response = await request(app.getHttpServer())
      .get(`${tasks()}?page=1&limit=1`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(response.body).toMatchObject({ page: 1, limit: 1, total: 2 });
    expect(response.body.items).toHaveLength(1);
  });

  it('rejects an invalid pagination parameter', async () => {
    await request(app.getHttpServer())
      .get(`${tasks()}?limit=500`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(400);
  });

  it('reads a task by id and returns 404 for an unknown one', async () => {
    const created = await request(app.getHttpServer())
      .post(tasks())
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ title: 'Read me' })
      .expect(201);

    const found = await request(app.getHttpServer())
      .get(`${tasks()}/${created.body.id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(found.body.title).toBe('Read me');

    const missing = await request(app.getHttpServer())
      .get(`${tasks()}/00000000-0000-4000-8000-000000000000`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(404);

    expect(missing.headers['content-type']).toMatch(
      /application\/problem\+json/,
    );
    expect(missing.body.title).toBe('Task not found');
  });

  it('rejects a non-uuid id with a 400 problem', async () => {
    const response = await request(app.getHttpServer())
      .get(`${tasks()}/not-a-uuid`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(400);

    expect(response.body.status).toBe(400);
  });

  it('updates a task', async () => {
    const created = await request(app.getHttpServer())
      .post(tasks())
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ title: 'Before' })
      .expect(201);

    const updated = await request(app.getHttpServer())
      .patch(`${tasks()}/${created.body.id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ title: 'After', status: 'done' })
      .expect(200);

    expect(updated.body.title).toBe('After');
    expect(updated.body.status).toBe('done');
  });

  it('deletes a task then returns 404', async () => {
    const created = await request(app.getHttpServer())
      .post(tasks())
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ title: 'Delete me' })
      .expect(201);

    await request(app.getHttpServer())
      .delete(`${tasks()}/${created.body.id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(204);

    await request(app.getHttpServer())
      .get(`${tasks()}/${created.body.id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(404);
  });

  it('rejects a request without a bearer token', async () => {
    const response = await request(app.getHttpServer())
      .get(tasks())
      .expect(401);

    expect(response.body.title).toBe('Unauthorized');
  });

  it('echoes a supplied request id', async () => {
    const response = await request(app.getHttpServer())
      .get('/health')
      .set('X-Request-Id', 'test-request-id')
      .expect(200);

    expect(response.headers['x-request-id']).toBe('test-request-id');
  });
});
