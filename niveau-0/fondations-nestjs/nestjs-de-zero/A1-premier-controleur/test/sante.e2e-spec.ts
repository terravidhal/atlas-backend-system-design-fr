import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';

// Test e2e : la vraie application est montée en mémoire, puis appelée en HTTP.
// Il prouve que la route existe et que le module est bien branché.
describe('GET /sante (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('répond 200 avec {"statut":"ok"}', async () => {
    const reponse = await request(app.getHttpServer()).get('/sante');

    expect(reponse.status).toBe(200);
    expect(reponse.headers['content-type']).toContain('application/json');
    expect(reponse.body).toEqual({ statut: 'ok' });
  });

  it('renvoie 404 pour une route inconnue sous /sante', async () => {
    const reponse = await request(app.getHttpServer()).get(
      '/sante/route-inconnue',
    );

    expect(reponse.status).toBe(404);
  });
});
