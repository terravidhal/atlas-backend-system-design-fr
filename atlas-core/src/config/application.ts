import type { INestApplication } from '@nestjs/common';
import { HttpExceptionFilter } from '../common/filters/http-exception.filter.js';
import { requestContext } from '../common/logging/request-context.middleware.js';
import { MetricsRegistry } from '../observability/metrics.js';
import { requestTrace } from '../observability/tracing.middleware.js';
import { createValidationPipe } from './validation.js';

// Used by the application and by the e2e tests. Keeping it in one place avoids
// a test seeing a response format different from the real application.
export function configureApplication(app: INestApplication): INestApplication {
  // Trace and metrics first: they wrap the whole request, including the access
  // log and the exception filter, so an error still produces a span and a
  // metric sample.
  app.use(requestTrace(app.get(MetricsRegistry)));

  // The access log is a middleware: it listens on `finish` and sees the final
  // status, after guards and the exception filter.
  app.use(requestContext());

  app.useGlobalPipes(createValidationPipe());

  // The filter applies to every route, including unknown ones: a 404 also has
  // the single problem+json format.
  app.useGlobalFilters(new HttpExceptionFilter());

  return app;
}
