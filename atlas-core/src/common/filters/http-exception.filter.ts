import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
import { Catch, HttpException, HttpStatus } from '@nestjs/common';
import type { Response } from 'express';
import type { RequestWithId } from '../logging/request-context.middleware.js';

// An error always has the same shape, described by RFC 9457 "Problem Details
// for HTTP APIs". A client reads `title`, `detail` and `status` the same way for
// every route.
export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  detail: string;
  instance: string;
  errors?: string[];
  // RFC 9457 extension: number of seconds before retrying.
  retryAfterSeconds?: number;
}

const TITLES: Record<number, string> = {
  [HttpStatus.BAD_REQUEST]: 'Bad Request',
  [HttpStatus.UNAUTHORIZED]: 'Unauthorized',
  [HttpStatus.FORBIDDEN]: 'Forbidden',
  [HttpStatus.NOT_FOUND]: 'Not Found',
  [HttpStatus.CONFLICT]: 'Conflict',
  [HttpStatus.UNPROCESSABLE_ENTITY]: 'Unprocessable Entity',
  [HttpStatus.TOO_MANY_REQUESTS]: 'Too Many Requests',
  [HttpStatus.INTERNAL_SERVER_ERROR]: 'Internal Server Error',
  [HttpStatus.SERVICE_UNAVAILABLE]: 'Service Unavailable',
};

// The filter catches everything. `HttpException` keeps its status and message;
// an unknown error becomes a neutral 500 without leaking technical details.
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const response = http.getResponse<Response>();
    const request = http.getRequest<RequestWithId>();
    const path = request.originalUrl ?? request.url ?? '';

    const problem = buildProblem(exception, path);

    // A 500 hides the real cause from the client but keeps it in the server
    // log so it can be fixed. The log line carries the correlation id.
    if (problem.status === HttpStatus.INTERNAL_SERVER_ERROR) {
      process.stdout.write(
        `${JSON.stringify({
          timestamp: new Date().toISOString(),
          level: 'error',
          type: 'exception',
          requestId: request.requestId ?? null,
          traceId: request.trace?.traceId ?? null,
          spanId: request.trace?.spanId ?? null,
          method: request.method,
          path,
          message: exception instanceof Error ? exception.message : String(exception),
          stack: exception instanceof Error ? exception.stack : undefined,
        })}\n`,
      );
    }

    response
      .status(problem.status)
      .type('application/problem+json');

    // RFC 9110: a 429 that tells the client when to retry should carry the
    // same delay in the Retry-After header as in the problem body.
    if (typeof problem.retryAfterSeconds === 'number') {
      response.setHeader('Retry-After', String(problem.retryAfterSeconds));
    }

    response.json(problem);
  }
}

export function buildProblem(exception: unknown, path: string): ProblemDetails {
  if (!(exception instanceof HttpException)) {
    return {
      type: 'about:blank',
      title: TITLES[HttpStatus.INTERNAL_SERVER_ERROR],
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      detail: 'An unexpected error occurred.',
      instance: path,
    };
  }

  const status = exception.getStatus();
  const body = exception.getResponse();
  const defaultTitle = TITLES[status] ?? 'HTTP Error';

  if (typeof body === 'object' && body !== null) {
    const fields = body as Record<string, unknown>;
    const messages = fields.message;

    // `ValidationPipe` returns an array of messages. Put them in `errors` and
    // keep a short `detail` that a human can read.
    if (Array.isArray(messages)) {
      return {
        type: typeof fields.type === 'string' ? fields.type : 'about:blank',
        title: typeof fields.title === 'string' ? fields.title : defaultTitle,
        status,
        detail:
          typeof fields.detail === 'string'
            ? fields.detail
            : 'The request body is invalid.',
        instance:
          typeof fields.instance === 'string' ? fields.instance : path,
        errors: messages.map(String),
        ...retryAfterField(fields),
      };
    }

    return {
      type: typeof fields.type === 'string' ? fields.type : 'about:blank',
      title: typeof fields.title === 'string' ? fields.title : defaultTitle,
      status,
      detail:
        typeof fields.detail === 'string'
          ? fields.detail
          : typeof messages === 'string'
            ? messages
            : exception.message,
      instance: typeof fields.instance === 'string' ? fields.instance : path,
      ...retryAfterField(fields),
    };
  }

  return {
    type: 'about:blank',
    title: defaultTitle,
    status,
    detail: typeof body === 'string' ? body : exception.message,
    instance: path,
  };
}

// RFC 9457 allows extension fields. Keep the number of seconds provided by the
// rate limiter instead of inventing one.
function retryAfterField(
  fields: Record<string, unknown>,
): { retryAfterSeconds?: number } {
  return typeof fields.retryAfterSeconds === 'number'
    ? { retryAfterSeconds: fields.retryAfterSeconds }
    : {};
}
