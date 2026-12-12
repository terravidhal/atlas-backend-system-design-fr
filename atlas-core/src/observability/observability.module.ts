import { Module } from '@nestjs/common';
import { MetricsController } from './metrics.controller.js';
import { MetricsRegistry } from './metrics.js';

// Observability is a module of its own so the rest of the application does not
// depend on the metrics implementation. The registry is exported because the
// HTTP middleware needs it to record each request.
@Module({
  controllers: [MetricsController],
  providers: [MetricsRegistry],
  exports: [MetricsRegistry],
})
export class ObservabilityModule {}
