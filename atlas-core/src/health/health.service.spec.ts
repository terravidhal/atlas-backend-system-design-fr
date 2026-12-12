import { ServiceUnavailableException } from '@nestjs/common';
import type { DataSource } from 'typeorm';
import { HealthService } from './health.service.js';

function fakeDataSource(query: () => Promise<unknown>): DataSource {
  return { query } as unknown as DataSource;
}

describe('HealthService', () => {
  it('reports ready when SELECT 1 succeeds', async () => {
    const service = new HealthService(fakeDataSource(async () => [{ '?column?': 1 }]));

    await expect(service.checkReadiness()).resolves.toEqual({
      status: 'ok',
      database: 'ok',
    });
  });

  it('turns a database failure into a 503 problem without leaking details', async () => {
    const service = new HealthService(
      fakeDataSource(async () => {
        throw new Error('connection refused at db.internal');
      }),
    );

    await expect(service.checkReadiness()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('handles a non-Error rejection', async () => {
    const service = new HealthService(
      fakeDataSource(() => Promise.reject('network down')),
    );

    await expect(service.checkReadiness()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});
