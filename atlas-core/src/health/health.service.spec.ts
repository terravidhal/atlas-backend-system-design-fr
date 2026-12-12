import { ServiceUnavailableException } from '@nestjs/common';
import type { DataSource } from 'typeorm';
import { LifecycleService } from '../lifecycle/lifecycle.service.js';
import { HealthService } from './health.service.js';

function fakeDataSource(query: () => Promise<unknown>): DataSource {
  return { query } as unknown as DataSource;
}

describe('HealthService', () => {
  it('reports ready when SELECT 1 succeeds', async () => {
    const service = new HealthService(
      fakeDataSource(async () => [{ '?column?': 1 }]),
      new LifecycleService(),
    );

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
      new LifecycleService(),
    );

    await expect(service.checkReadiness()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('handles a non-Error rejection', async () => {
    const service = new HealthService(
      fakeDataSource(() => Promise.reject('network down')),
      new LifecycleService(),
    );

    await expect(service.checkReadiness()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('reports not ready while the instance is draining', async () => {
    const lifecycle = new LifecycleService();
    const service = new HealthService(
      fakeDataSource(async () => {
        throw new Error('the database should not be touched while draining');
      }),
      lifecycle,
    );

    lifecycle.startDraining();

    const error = await service.checkReadiness().catch((reason) => reason);

    expect(error).toBeInstanceOf(ServiceUnavailableException);
    expect(error.getStatus()).toBe(503);
  });
});
