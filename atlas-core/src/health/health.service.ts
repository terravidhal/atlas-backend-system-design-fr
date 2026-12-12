import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { LifecycleService } from '../lifecycle/lifecycle.service.js';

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

  constructor(
    @InjectDataSource() private readonly database: DataSource,
    private readonly lifecycle: LifecycleService,
  ) {}

  async checkReadiness(): Promise<ReadinessState> {
    // Step 1: a draining instance stays alive but is no longer ready. The load
    // balancer polls this route; a 503 here removes it before the socket closes,
    // so requests already accepted can finish. `GET /health` stays 200, so an
    // orchestrator does not mistake a planned drain for a crashed process.
    if (this.lifecycle.isDraining) {
      throw new ServiceUnavailableException({
        type: 'https://atlas-core.dev/problems/instance-draining',
        title: 'Service Unavailable',
        status: 503,
        detail: 'This instance is shutting down and no longer receives traffic.',
      });
    }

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
