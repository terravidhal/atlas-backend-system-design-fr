import type { NextFunction, Request, Response } from 'express';
import type { MetricsRegistry } from './metrics.js';
import {
  formatTraceparent,
  generateSpanId,
  generateTraceId,
  parseTraceparent,
} from './trace.js';

export interface RequestTrace {
  traceId: string;
  spanId: string;
  parentSpanId: string | null;
  sampled: boolean;
  startedAt: number;
}

export interface RequestWithTrace extends Request {
  trace?: RequestTrace;
}

const UNMATCHED_ROUTE = 'unmatched';

// One middleware for three jobs that share the same request lifecycle:
// 1. create or join a trace (`traceparent`), and echo it to the client;
// 2. record the HTTP metrics (count, latency, in-flight);
// 3. write one JSON span line to stdout.
//
// The route label comes from Express' matched route (`/tasks/:id`), never from
// the raw path. This keeps metric cardinality bounded even when clients probe
// random URLs.
export function requestTrace(metrics: MetricsRegistry) {
  return (request: RequestWithTrace, response: Response, next: NextFunction) => {
    const incoming = parseTraceparent(request.header('traceparent'));
    const traceId = incoming?.traceId ?? generateTraceId();
    const parentSpanId = incoming?.parentSpanId ?? null;
    const spanId = generateSpanId();
    const sampled = incoming?.sampled ?? true;
    const start = process.hrtime.bigint();
    const startDate = new Date();

    request.trace = {
      traceId,
      spanId,
      parentSpanId,
      sampled,
      startedAt: startDate.getTime(),
    };

    response.setHeader(
      'traceparent',
      formatTraceparent(traceId, spanId, sampled),
    );

    metrics.beginRequest();

    let completed = false;

    const complete = (): void => {
      if (completed) {
        return;
      }

      completed = true;

      const durationSeconds = Number(process.hrtime.bigint() - start) / 1e9;
      const route = routeLabel(request);
      // A connection closed before the response finished is not a 200.
      const status = response.writableEnded ? response.statusCode : 499;

      metrics.observeHttpRequest({
        method: request.method,
        route,
        status,
        durationSeconds,
      });
      metrics.endRequest();

      process.stdout.write(
        `${JSON.stringify({
          timestamp: startDate.toISOString(),
          level: status >= 500 ? 'error' : 'info',
          type: 'span',
          name: `${request.method} ${route}`,
          traceId,
          spanId,
          parentSpanId,
          durationMs: Number((durationSeconds * 1000).toFixed(2)),
          status,
        })}\n`,
      );
    };

    // `finish` is the normal path. `close` also fires when a client aborts, so
    // the in-flight gauge cannot drift upward forever.
    response.on('finish', complete);
    response.on('close', complete);

    next();
  };
}

export function routeLabel(request: Request): string {
  const matched = request.route as { path?: unknown } | undefined;

  if (typeof matched?.path === 'string' && matched.path.length > 0) {
    return `${request.baseUrl ?? ''}${matched.path}` || '/';
  }

  return UNMATCHED_ROUTE;
}
