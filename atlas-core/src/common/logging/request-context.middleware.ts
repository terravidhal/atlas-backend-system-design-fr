import { randomUUID } from 'node:crypto';
import type { NextFunction, Response } from 'express';
import type { RequestWithTrace } from '../../observability/tracing.middleware.js';

export interface RequestWithId extends RequestWithTrace {
  requestId?: string;
}

const HEADER = 'x-request-id';
const MAX_INCOMING_LENGTH = 200;

// Access log + correlation id. The middleware reuses an incoming `X-Request-Id`
// when it looks sane, otherwise it generates one. The id is echoed to the
// client and written in every access log line, so a client report can be
// matched to one request. The body, headers and cookies are never logged.
export function requestContext() {
  return (request: RequestWithId, response: Response, next: NextFunction) => {
    const incoming = request.header(HEADER);
    const requestId =
      incoming && incoming.trim().length <= MAX_INCOMING_LENGTH
        ? incoming.trim()
        : randomUUID();

    request.requestId = requestId;
    response.setHeader('X-Request-Id', requestId);

    const start = process.hrtime.bigint();

    response.on('finish', () => {
      const durationMs = Number(process.hrtime.bigint() - start) / 1_000_000;

      process.stdout.write(
        `${JSON.stringify({
          timestamp: new Date().toISOString(),
          level: response.statusCode >= 500 ? 'error' : 'info',
          type: 'access',
          requestId,
          traceId: request.trace?.traceId ?? null,
          spanId: request.trace?.spanId ?? null,
          method: request.method,
          path: request.path,
          status: response.statusCode,
          durationMs: Number(durationMs.toFixed(2)),
        })}\n`,
      );
    });

    next();
  };
}
