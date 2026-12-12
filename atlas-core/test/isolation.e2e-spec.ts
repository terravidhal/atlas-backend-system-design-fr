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

// The isolation contract of week 5: two users, two workspaces. A user must
// never read or modify the other workspace's data. A non-member gets 404 (the
// workspace is not revealed); a member without the role gets 403.
describe('Workspace isolation (e2e)', () => {
  let app: INestApplication;
  let database: TestDatabase;

  let aliceToken: string;
  let bobToken: string;
  let aliceWorkspace: string;
  let bobWorkspace: string;
  let aliceTask: string;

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

  async function createWorkspace(
    token: string,
    name: string,
  ): Promise<string> {
    const response = await request(app.getHttpServer())
      .post('/workspaces')
      .set('Authorization', `Bearer ${token}`)
      .send({ name })
      .expect(201);

    return response.body.id as string;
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

    await register('alice@example.test');
    await register('bob@example.test');
    aliceToken = await login('alice@example.test');
    bobToken = await login('bob@example.test');

    aliceWorkspace = await createWorkspace(aliceToken, 'Alice works');
    bobWorkspace = await createWorkspace(bobToken, 'Bob works');

    const task = await request(app.getHttpServer())
      .post(`/workspaces/${aliceWorkspace}/tasks`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ title: 'Alice secret' })
      .expect(201);

    aliceTask = task.body.id as string;
  });

  it('lists only the workspaces the user belongs to', async () => {
    const response = await request(app.getHttpServer())
      .get('/workspaces')
      .set('Authorization', `Bearer ${aliceToken}`)
      .expect(200);

    expect(response.body.map((workspace: { id: string }) => workspace.id)).toEqual(
      [aliceWorkspace],
    );
  });

  it('returns 404 when a non-member reads another workspace', async () => {
    const response = await request(app.getHttpServer())
      .get(`/workspaces/${bobWorkspace}`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .expect(404);

    expect(response.body.title).toBe('Workspace not found');
  });

  it('returns 404 when a non-member lists another workspace tasks', async () => {
    await request(app.getHttpServer())
      .get(`/workspaces/${bobWorkspace}/tasks`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .expect(404);
  });

  it('returns 401 when the account behind a signed token no longer exists', async () => {
    // The access token is still cryptographically valid, but the account is
    // gone. The authorization context must refuse it before any workspace data
    // is read: a deleted account is not a non-member.
    await database.dataSource.query('DELETE FROM users WHERE email = $1', [
      'alice@example.test',
    ]);

    await request(app.getHttpServer())
      .get(`/workspaces/${bobWorkspace}/tasks`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .expect(401);
  });

  it('returns 404 when a non-member reads a task through that workspace', async () => {
    await request(app.getHttpServer())
      .get(`/workspaces/${bobWorkspace}/tasks/${aliceTask}`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .expect(404);
  });

  it('returns 404 when a member reads a task id from another workspace', async () => {
    await request(app.getHttpServer())
      .get(`/workspaces/${aliceWorkspace}/tasks/${aliceTask}`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .get(`/workspaces/${bobWorkspace}/tasks/${aliceTask}`)
      .set('Authorization', `Bearer ${bobToken}`)
      .expect(404);
  });

  it('returns 404 when a non-member deletes another workspace', async () => {
    await request(app.getHttpServer())
      .delete(`/workspaces/${bobWorkspace}`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .expect(404);

    await request(app.getHttpServer())
      .get(`/workspaces/${bobWorkspace}`)
      .set('Authorization', `Bearer ${bobToken}`)
      .expect(200);
  });

  it('returns 403 when a plain member tries an owner-only action', async () => {
    await request(app.getHttpServer())
      .post(`/workspaces/${bobWorkspace}/members`)
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ email: 'alice@example.test' })
      .expect(201);

    const read = await request(app.getHttpServer())
      .get(`/workspaces/${bobWorkspace}`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .expect(200);
    expect(read.body.id).toBe(bobWorkspace);

    await request(app.getHttpServer())
      .patch(`/workspaces/${bobWorkspace}`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ name: 'Hijacked' })
      .expect(403);

    await request(app.getHttpServer())
      .delete(`/workspaces/${bobWorkspace}`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .post(`/workspaces/${bobWorkspace}/members`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ email: 'alice@example.test' })
      .expect(403);
  });

  it('lets a member read the shared workspace tasks after being added', async () => {
    await request(app.getHttpServer())
      .post(`/workspaces/${bobWorkspace}/members`)
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ email: 'alice@example.test' })
      .expect(201);

    const bobTask = await request(app.getHttpServer())
      .post(`/workspaces/${bobWorkspace}/tasks`)
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ title: 'Bob task' })
      .expect(201);

    const response = await request(app.getHttpServer())
      .get(`/workspaces/${bobWorkspace}/tasks`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .expect(200);

    expect(
      response.body.items.map((task: { id: string }) => task.id),
    ).toContain(bobTask.body.id);
  });
});
