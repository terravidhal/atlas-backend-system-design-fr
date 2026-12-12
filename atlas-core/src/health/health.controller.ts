import { Controller, Get } from '@nestjs/common';
import type { ReadinessState } from './health.service.js';
import { HealthService } from './health.service.js';

@Controller('health')
export class HealthController {
  constructor(private readonly health: HealthService) {}

  // Liveness: it depends on no external resource. If it answers, the Nest
  // process is listening and can serve traffic.
  @Get()
  alive(): { status: string } {
    return { status: 'ok' };
  }

  // Readiness: it checks PostgreSQL. An orchestrator sends traffic to an
  // instance only when this route returns 200.
  @Get('ready')
  ready(): Promise<ReadinessState> {
    return this.health.checkReadiness();
  }
}
