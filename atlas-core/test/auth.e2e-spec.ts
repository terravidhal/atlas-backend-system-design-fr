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

describe('Auth (e2e)', () => {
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

  beforeEach(async () => {
    await resetDatabase(database);
  });

  async function register(email = 'user@example.test'): Promise<void> {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email, password: PASSWORD })
      .expect(201);
  }

  async function login(
    email = 'user@example.test',
    password = PASSWORD,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, password })
      .expect(200);

    return {
      accessToken: response.body.accessToken as string,
      refreshToken: response.body.refreshToken as string,
    };
  }

  it('registers an account without exposing the password hash', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: '  New@Example.test ', password: PASSWORD })
      .expect(201);

    expect(response.body).toMatchObject({ email: 'new@example.test' });
    expect(response.body.id).toBeDefined();
    expect(response.body.passwordHash).toBeUndefined();
    expect(response.body.password_hash).toBeUndefined();
  });

  it('refuses a duplicate email with 409', async () => {
    await register();

    const response = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'user@example.test', password: PASSWORD })
      .expect(409);

    expect(response.body.title).toBe('Email already used');
  });

  it('refuses a short password with 400', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'user@example.test', password: 'short' })
      .expect(400);
  });

  it('logs in with valid credentials and returns a token pair', async () => {
    await register();

    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'user@example.test', password: PASSWORD })
      .expect(200);

    expect(response.body.tokenType).toBe('Bearer');
    expect(response.body.expiresIn).toBe(900);
    expect(response.body.accessToken.split('.')).toHaveLength(3);
    expect(response.body.refreshToken.length).toBeGreaterThan(30);
  });

  it('refuses a wrong password and an unknown email with 401', async () => {
    await register();

    const wrong = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'user@example.test', password: 'wrong password value' })
      .expect(401);
    expect(wrong.body.title).toBe('Invalid credentials');

    const unknown = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'nobody@example.test', password: PASSWORD })
      .expect(401);
    expect(unknown.body.title).toBe('Invalid credentials');
  });

  it('rotates the refresh token and refuses reuse of the old one', async () => {
    await register();
    const first = await login();

    const refreshed = await request(app.getHttpServer())
      .post('/auth/refresh')
      .send({ refreshToken: first.refreshToken })
      .expect(200);
    expect(refreshed.body.refreshToken).not.toBe(first.refreshToken);

    // Reusing the rotated token is treated as theft: 401 and the family dies.
    await request(app.getHttpServer())
      .post('/auth/refresh')
      .send({ refreshToken: first.refreshToken })
      .expect(401);

    // The token issued by the rotation is revoked too.
    await request(app.getHttpServer())
      .post('/auth/refresh')
      .send({ refreshToken: refreshed.body.refreshToken })
      .expect(401);
  });

  it('revokes the session on logout', async () => {
    await register();
    const session = await login();

    await request(app.getHttpServer())
      .post('/auth/logout')
      .send({ refreshToken: session.refreshToken })
      .expect(204);

    await request(app.getHttpServer())
      .post('/auth/refresh')
      .send({ refreshToken: session.refreshToken })
      .expect(401);
  });

  it('returns the current user for /auth/me and refuses a missing token', async () => {
    await register();
    const session = await login();

    const me = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${session.accessToken}`)
      .expect(200);
    expect(me.body).toMatchObject({ email: 'user@example.test' });

    await request(app.getHttpServer()).get('/auth/me').expect(401);

    await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', 'Bearer not-a-token')
      .expect(401);
  });
});
