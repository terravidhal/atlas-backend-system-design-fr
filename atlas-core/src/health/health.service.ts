import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

export interface ReadinessState {
  status: 'ok';
  database: 'ok';
}

// The readiness probe checks the one dependency the API cannot live without:
// PostgreSQL. The liveness probe stays in the controller and touches nothing.
// An orchestrator can then restart a stuck process without restarting a whole
// container just because the database is briefly slow.
@Injectable()
export class HealthService {
  private readonly logger = new Logger(HealthService.name);

  constructor(@InjectDataSource() private readonly database: DataSource) {}

  async checkReadiness(): Promise<ReadinessState> {
    try {
      // `SELECT 1` is the smallest query that proves a usable connection. It
      // reads no table and does not depend on the schema.
      await this.database.query('SELECT 1');
    } catch (error) {
      // The technical detail stays in the server log. The client gets a neutral
      // RFC 9457 problem with no database address and no driver message.
      this.logger.warn(
        'Database unavailable for the readiness probe',
        error instanceof Error ? error.message : String(error),
      );

      throw new ServiceUnavailableException({
        type: 'https://atlas-core.dev/problems/database-unavailable',
        title: 'Service Unavailable',
        status: 503,
        detail: 'The database is not responding right now.',
      });
    }

    return { status: 'ok', database: 'ok' };
  }
}
