import type { INestApplication } from '@nestjs/common';
import { HttpStatus } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { LoginBusyError, LoginHashLimiter } from '../src/auth/login-hash-limiter.js';
import { configureApplication } from '../src/config/application.js';
import { MetricsRegistry } from '../src/observability/metrics.js';
import {
  resetDatabase,
  startTestDatabase,
  stopTestDatabase,
} from './support/test-database.js';
import type { TestDatabase } from './support/test-database.js';

const PASSWORD = 'correct horse battery staple';
const RETRY_AFTER_SECONDS = 2;

// The real gate is covered by the unit tests. Here a stub throws the same
// LoginBusyError so the HTTP contract (429, Retry-After, problem+json) is
// checked end to end without relying on timing two concurrent Argon2 hashes.
describe('Auth login overload (e2e)', () => {
  let app: INestApplication;
  let database: TestDatabase;

  beforeAll(async () => {
    database = await startTestDatabase();

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(LoginHashLimiter)
      .useFactory({
        inject: [MetricsRegistry],
        factory: (metrics: MetricsRegistry) => ({
          run: () => {
            // The real limiter records the same counter in its onRefuse
            // callback; this stub keeps the e2e independent of hash timing.
            metrics.recordLoginBusy();
            throw new LoginBusyError(RETRY_AFTER_SECONDS);
          },
        }),
      })
      .compile();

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

  it('returns 429 with Retry-After when the login gate is full', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'user@example.test', password: PASSWORD })
      .expect(201);

    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'user@example.test', password: PASSWORD })
      .expect(HttpStatus.TOO_MANY_REQUESTS);

    expect(response.headers['retry-after']).toBe(String(RETRY_AFTER_SECONDS));
    expect(response.headers['content-type']).toContain(
      'application/problem+json',
    );
    expect(response.body).toMatchObject({
      type: 'https://atlas-core.dev/problems/login-busy',
      title: 'Too Many Requests',
      status: HttpStatus.TOO_MANY_REQUESTS,
      retryAfterSeconds: RETRY_AFTER_SECONDS,
    });

    const metrics = await request(app.getHttpServer())
      .get('/metrics')
      .expect(200);
    expect(metrics.text).toContain('login_busy_total 1');
  });
});
