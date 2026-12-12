import { readFile } from 'node:fs/promises';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { openApiDocument } from '../../contract/openapi-document.js';
import { AppModule } from '../../src/app.module.js';
import { configureApplication } from '../../src/config/application.js';
import {
  resetDatabase,
  startTestDatabase,
  stopTestDatabase,
} from '../support/test-database.js';
import type { TestDatabase } from '../support/test-database.js';
import { validate } from '../support/openapi-contract.js';

const PASSWORD = 'correct horse battery staple';

// Contract tests. They read the same OpenAPI document that generates
// `openapi.yaml` and check the live HTTP responses against its schemas. A route
// that changes shape without changing the contract fails here, before a client
// discovers it.

type Operation = Record<string, unknown>;

function operation(path: string, method: string): Operation {
  const paths = openApiDocument.paths as Record<string, Record<string, Operation>>;

  return paths[path][method];
}

function responseSchema(
  path: string,
  method: string,
  status: string,
  contentType = 'application/json',
): Record<string, unknown> {
  const responses = operation(path, method).responses as Record<
    string,
    { content?: Record<string, { schema?: Record<string, unknown> }> }
  >;
  const response = responses[status];

  if (!response?.content?.[contentType]?.schema) {
    throw new Error(
      `No ${contentType} schema for ${method.toUpperCase()} ${path} ${status}`,
    );
  }

  return response.content[contentType].schema;
}

function expectValid(
  schema: Record<string, unknown>,
  value: unknown,
  label: string,
): void {
  const errors = validate(openApiDocument, schema, value);

  expect(errors, `${label}\n${errors.join('\n')}`).toEqual([]);
}

describe('OpenAPI contract', () => {
  let app: INestApplication;
  let database: TestDatabase;
  let token: string;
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
    token = await login('owner@example.test');

    const workspace = await request(app.getHttpServer())
      .post('/workspaces')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Contract' })
      .expect(201);

    workspaceId = workspace.body.id as string;
  });

  it('describes every route with an operation id and a versioned 3.1 document', async () => {
    expect(openApiDocument.openapi).toBe('3.1.0');

    const expected = [
      '/health',
      '/health/ready',
      '/metrics',
      '/auth/register',
      '/auth/login',
      '/auth/refresh',
      '/auth/logout',
      '/auth/me',
      '/workspaces',
      '/workspaces/{workspaceId}',
      '/workspaces/{workspaceId}/members',
      '/workspaces/{workspaceId}/tasks',
      '/workspaces/{workspaceId}/tasks/{id}',
    ];
    const paths = openApiDocument.paths as Record<string, unknown>;

    expect(Object.keys(paths).sort()).toEqual(expected.sort());

    for (const [path, methods] of Object.entries(paths)) {
      for (const [method, value] of Object.entries(
        methods as Record<string, Operation>,
      )) {
        expect(value.operationId, `${method.toUpperCase()} ${path}`).toBeTruthy();
        expect(value.responses, `${method.toUpperCase()} ${path}`).toBeTruthy();
      }
    }

    const yaml = await readFile('openapi.yaml', 'utf8');
    expect(yaml).toContain('openapi: 3.1.0');
  });

  it('matches the health, readiness and metrics responses', async () => {
    const health = await request(app.getHttpServer()).get('/health').expect(200);
    expectValid(responseSchema('/health', 'get', '200'), health.body, 'health');

    const ready = await request(app.getHttpServer())
      .get('/health/ready')
      .expect(200);
    expectValid(
      responseSchema('/health/ready', 'get', '200'),
      ready.body,
      'readiness',
    );

    const metrics = await request(app.getHttpServer()).get('/metrics').expect(200);
    expect(metrics.headers['content-type']).toMatch(/text\/plain/);
    expect(metrics.text).toContain('http_requests_total');
  });

  it('matches the authentication responses', async () => {
    const registered = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'contract@example.test', password: PASSWORD })
      .expect(201);
    expectValid(
      responseSchema('/auth/register', 'post', '201'),
      registered.body,
      'register',
    );

    const loggedIn = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'contract@example.test', password: PASSWORD })
      .expect(200);
    expectValid(
      responseSchema('/auth/login', 'post', '200'),
      loggedIn.body,
      'login',
    );

    const me = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${loggedIn.body.accessToken}`)
      .expect(200);
    expectValid(responseSchema('/auth/me', 'get', '200'), me.body, 'me');

    const refreshed = await request(app.getHttpServer())
      .post('/auth/refresh')
      .send({ refreshToken: loggedIn.body.refreshToken })
      .expect(200);
    expectValid(
      responseSchema('/auth/refresh', 'post', '200'),
      refreshed.body,
      'refresh',
    );

    await request(app.getHttpServer())
      .post('/auth/logout')
      .send({ refreshToken: refreshed.body.refreshToken })
      .expect(204);
  });

  it('matches the workspace and member responses', async () => {
    const list = await request(app.getHttpServer())
      .get('/workspaces')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expectValid(responseSchema('/workspaces', 'get', '200'), list.body, 'workspaces');

    const read = await request(app.getHttpServer())
      .get(`/workspaces/${workspaceId}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expectValid(
      responseSchema('/workspaces/{workspaceId}', 'get', '200'),
      read.body,
      'workspace',
    );

    const renamed = await request(app.getHttpServer())
      .patch(`/workspaces/${workspaceId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Renamed contract' })
      .expect(200);
    expectValid(
      responseSchema('/workspaces/{workspaceId}', 'patch', '200'),
      renamed.body,
      'rename workspace',
    );

    const members = await request(app.getHttpServer())
      .get(`/workspaces/${workspaceId}/members`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expectValid(
      responseSchema('/workspaces/{workspaceId}/members', 'get', '200'),
      members.body,
      'members',
    );

    await register('member@example.test');
    const added = await request(app.getHttpServer())
      .post(`/workspaces/${workspaceId}/members`)
      .set('Authorization', `Bearer ${token}`)
      .send({ email: 'member@example.test' })
      .expect(201);
    expectValid(
      responseSchema('/workspaces/{workspaceId}/members', 'post', '201'),
      added.body,
      'add member',
    );
  });

  it('matches the task responses and the problem+json errors', async () => {
    const created = await request(app.getHttpServer())
      .post(`/workspaces/${workspaceId}/tasks`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Contract task', description: 'Checked by the contract.' })
      .expect(201);
    expectValid(
      responseSchema('/workspaces/{workspaceId}/tasks', 'post', '201'),
      created.body,
      'create task',
    );

    const listed = await request(app.getHttpServer())
      .get(`/workspaces/${workspaceId}/tasks?page=1&limit=20&status=todo`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expectValid(
      responseSchema('/workspaces/{workspaceId}/tasks', 'get', '200'),
      listed.body,
      'list tasks',
    );

    const read = await request(app.getHttpServer())
      .get(`/workspaces/${workspaceId}/tasks/${created.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expectValid(
      responseSchema('/workspaces/{workspaceId}/tasks/{id}', 'get', '200'),
      read.body,
      'get task',
    );

    const updated = await request(app.getHttpServer())
      .patch(`/workspaces/${workspaceId}/tasks/${created.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'done' })
      .expect(200);
    expectValid(
      responseSchema('/workspaces/{workspaceId}/tasks/{id}', 'patch', '200'),
      updated.body,
      'update task',
    );

    await request(app.getHttpServer())
      .delete(`/workspaces/${workspaceId}/tasks/${created.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(204);

    const missing = await request(app.getHttpServer())
      .get(`/workspaces/${workspaceId}/tasks/${created.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(404);
    expectValid(
      responseSchema(
        '/workspaces/{workspaceId}/tasks/{id}',
        'get',
        '404',
        'application/problem+json',
      ),
      missing.body,
      'task not found',
    );

    const unauthorized = await request(app.getHttpServer())
      .get('/workspaces')
      .expect(401);
    expectValid(
      responseSchema(
        '/workspaces',
        'get',
        '401',
        'application/problem+json',
      ),
      unauthorized.body,
      'unauthorized',
    );

    const invalid = await request(app.getHttpServer())
      .post(`/workspaces/${workspaceId}/tasks`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: '   ' })
      .expect(400);
    expectValid(
      responseSchema(
        '/workspaces/{workspaceId}/tasks',
        'post',
        '400',
        'application/problem+json',
      ),
      invalid.body,
      'invalid task',
    );
    expect(Array.isArray(invalid.body.errors)).toBe(true);
  });
});
