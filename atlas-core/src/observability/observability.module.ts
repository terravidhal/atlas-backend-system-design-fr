import { Module } from '@nestjs/common';
import { DatabaseInstrumentation } from './database-instrumentation.service.js';
import { HashingInstrumentation } from './hashing-instrumentation.service.js';
import { MetricsController } from './metrics.controller.js';
import { MetricsRegistry } from './metrics.js';

// Observability is a module of its own so the rest of the application does not
// depend on the metrics implementation. The registry is exported because the
// HTTP middleware needs it to record each request.
//
// `DatabaseInstrumentation` is the N1-1 SQL/pool instrument and
// `HashingInstrumentation` is the N1-2a Argon2id instrument. Both are providers
// and not imports: they only act when their `*_INSTRUMENTATION` flag is true.
@Module({
  controllers: [MetricsController],
  providers: [MetricsRegistry, DatabaseInstrumentation, HashingInstrumentation],
  exports: [MetricsRegistry, HashingInstrumentation],
})
export class ObservabilityModule {}
