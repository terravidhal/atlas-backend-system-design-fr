import {
  BadRequestException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { buildProblem } from './http-exception.filter.js';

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
