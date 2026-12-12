import {
  BadRequestException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { ArgumentsHost } from '@nestjs/common';
import { LoginBusyError } from '../../auth/login-hash-limiter.js';
import { buildProblem, HttpExceptionFilter } from './http-exception.filter.js';

describe('buildProblem', () => {
  it('turns an unknown error into a neutral 500', () => {
    const problem = buildProblem(new Error('secret details'), '/tasks');

    expect(problem).toEqual({
      type: 'about:blank',
      title: 'Internal Server Error',
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      detail: 'An unexpected error occurred.',
      instance: '/tasks',
    });
  });

  it('keeps validation messages in the errors extension', () => {
    const exception = new BadRequestException({
      message: ['title must not be empty', 'page must be an integer'],
      error: 'Bad Request',
      statusCode: 400,
    });

    const problem = buildProblem(exception, '/tasks?page=x');

    expect(problem.status).toBe(400);
    expect(problem.title).toBe('Bad Request');
    expect(problem.errors).toEqual([
      'title must not be empty',
      'page must be an integer',
    ]);
    expect(problem.instance).toBe('/tasks?page=x');
  });

  it('preserves a custom problem body and falls back for missing fields', () => {
    const exception = new BadRequestException({
      type: 'https://atlas-core.dev/problems/invalid-task',
      detail: 'Task title must not be empty.',
    });

    const problem = buildProblem(exception, '/tasks');

    expect(problem.type).toBe('https://atlas-core.dev/problems/invalid-task');
    expect(problem.title).toBe('Bad Request');
    expect(problem.detail).toBe('Task title must not be empty.');
    expect(problem.instance).toBe('/tasks');
  });

  it('preserves the retryAfterSeconds extension', () => {
    const exception = new BadRequestException({
      message: 'slow down',
      retryAfterSeconds: 30,
    });

    expect(buildProblem(exception, '/tasks').retryAfterSeconds).toBe(30);
  });

  it('uses the message of an object body when it is a string', () => {
    const exception = new HttpException(
      { message: 'plain message' },
      HttpStatus.CONFLICT,
    );

    const problem = buildProblem(exception, '/tasks');

    expect(problem.title).toBe('Conflict');
    expect(problem.detail).toBe('plain message');
  });

  it('supports a plain string body', () => {
    const exception = new HttpException('raw body', HttpStatus.BAD_REQUEST);

    const problem = buildProblem(exception, '/tasks');

    expect(problem.detail).toBe('raw body');
    expect(problem.instance).toBe('/tasks');
  });

  it('uses a generic title for an unknown status', () => {
    const exception = new HttpException('teapot', 418);

    expect(buildProblem(exception, '/x').title).toBe('HTTP Error');
  });
});

describe('HttpExceptionFilter', () => {
  it('sets Retry-After when the problem carries a retry delay', () => {
    const headers: Record<string, string> = {};
    let status = 0;
    let body: unknown = null;

    const response = {
      status(value: number) {
        status = value;
        return this;
      },
      type() {
        return this;
      },
      setHeader(name: string, value: string) {
        headers[name] = value;
        return this;
      },
      json(value: unknown) {
        body = value;
        return this;
      },
    };

    const host = {
      switchToHttp: () => ({
        getResponse: () => response,
        getRequest: () => ({ originalUrl: '/auth/login' }),
      }),
    } as unknown as ArgumentsHost;

    new HttpExceptionFilter().catch(new LoginBusyError(2), host);

    expect(status).toBe(HttpStatus.TOO_MANY_REQUESTS);
    expect(headers['Retry-After']).toBe('2');
    expect(body).toMatchObject({
      type: 'https://atlas-core.dev/problems/login-busy',
      status: HttpStatus.TOO_MANY_REQUESTS,
      retryAfterSeconds: 2,
    });
  });
});
