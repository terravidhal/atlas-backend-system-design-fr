import type { INestApplication } from '@nestjs/common';
import { HttpStatus } from '@nestjs/common';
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
const ACCOUNT_LIMIT = 2;
const WINDOW_SECONDS = 60;

function counter(text: string, name: string, label: string): number {
  const line = text
    .split('\n')
    .find((entry) => entry.startsWith(`${name}{`) && entry.includes(label));

  return line ? Number.parseFloat(line.slice(line.lastIndexOf(' ') + 1)) : 0;
}

// The limiter itself is covered by unit tests. Here the HTTP contract is
// checked: 429 + Retry-After + problem+json, and the proof that an existing and
// an unknown account receive the same answer.
describe('Auth slow login rate limit (e2e)', () => {
  let app: INestApplication;
  let database: TestDatabase;
  const previous = {
    LOGIN_RATE_LIMIT: process.env.LOGIN_RATE_LIMIT,
    LOGIN_RATE_LIMIT_WINDOW_SECONDS:
      process.env.LOGIN_RATE_LIMIT_WINDOW_SECONDS,
    LOGIN_RATE_LIMIT_MAX_PER_ACCOUNT:
      process.env.LOGIN_RATE_LIMIT_MAX_PER_ACCOUNT,
    LOGIN_RATE_LIMIT_MAX_PER_ADDRESS:
      process.env.LOGIN_RATE_LIMIT_MAX_PER_ADDRESS,
  };

  beforeAll(async () => {
    process.env.LOGIN_RATE_LIMIT = 'true';
    process.env.LOGIN_RATE_LIMIT_WINDOW_SECONDS = String(WINDOW_SECONDS);
    process.env.LOGIN_RATE_LIMIT_MAX_PER_ACCOUNT = String(ACCOUNT_LIMIT);
    // Keep the address out of the way: this file proves the account axis.
    process.env.LOGIN_RATE_LIMIT_MAX_PER_ADDRESS = '1000';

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

    for (const [name, value] of Object.entries(previous)) {
      if (value === undefined) {
        delete process.env[name];
      } else {
        process.env[name] = value;
      }
    }
  });

  beforeEach(async () => {
    await resetDatabase(database);
  });

  it('returns 429 with Retry-After and a generic problem body', async () => {
    const email = 'known@example.test';

    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email, password: PASSWORD })
      .expect(201);

    for (let attempt = 0; attempt < ACCOUNT_LIMIT; attempt += 1) {
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email, password: 'wrong password' })
        .expect(HttpStatus.UNAUTHORIZED);
    }

    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, password: PASSWORD })
      .expect(HttpStatus.TOO_MANY_REQUESTS);

    expect(response.headers['content-type']).toContain(
      'application/problem+json',
    );
    expect(Number(response.headers['retry-after'])).toBeGreaterThanOrEqual(1);
    expect(Number(response.headers['retry-after'])).toBeLessThanOrEqual(
      WINDOW_SECONDS,
    );
    expect(response.body).toMatchObject({
      type: 'https://atlas-core.dev/problems/login-rate-limited',
      title: 'Too Many Requests',
      status: HttpStatus.TOO_MANY_REQUESTS,
      retryAfterSeconds: expect.any(Number),
    });
    expect(JSON.stringify(response.body)).not.toContain(email);

    const metrics = await request(app.getHttpServer())
      .get('/metrics')
      .expect(200);
    expect(
      counter(metrics.text, 'login_rate_limited_total', 'axis="account"'),
    ).toBeGreaterThanOrEqual(1);
    expect(metrics.text).toContain('login_rate_limited_total{axis="address"}');
    // The metric exposes the axis only, never the email that was claimed.
    expect(metrics.text).not.toContain(email);
  });

  it('answers the same for an unknown account', async () => {
    const email = 'missing@example.test';

    const first = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, password: 'wrong password' })
      .expect(HttpStatus.UNAUTHORIZED);

    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, password: 'wrong password' })
      .expect(HttpStatus.UNAUTHORIZED);

    const refused = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, password: 'wrong password' })
      .expect(HttpStatus.TOO_MANY_REQUESTS);

    // An unknown account gets the same 401 as a known one, then the same 429.
    expect(first.body).toMatchObject({
      type: 'https://atlas-core.dev/problems/invalid-credentials',
      status: HttpStatus.UNAUTHORIZED,
    });
    expect(refused.body).toMatchObject({
      type: 'https://atlas-core.dev/problems/login-rate-limited',
      title: 'Too Many Requests',
      status: HttpStatus.TOO_MANY_REQUESTS,
      retryAfterSeconds: expect.any(Number),
    });
    expect(JSON.stringify(refused.body)).not.toContain(email);
  });
});
