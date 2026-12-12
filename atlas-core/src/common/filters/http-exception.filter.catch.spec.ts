import type { ArgumentsHost } from '@nestjs/common';
import { BadRequestException } from '@nestjs/common';
import type { Response } from 'express';
import { HttpExceptionFilter } from './http-exception.filter.js';
import type { RequestWithId } from '../logging/request-context.middleware.js';

function createHost(request: Partial<RequestWithId>): {
  host: ArgumentsHost;
  response: {
    status: ReturnType<typeof vi.fn>;
    type: ReturnType<typeof vi.fn>;
    json: ReturnType<typeof vi.fn>;
  };
} {
  const response = {
    status: vi.fn(),
    type: vi.fn(),
    json: vi.fn(),
  };
  response.status.mockReturnValue(response);
  response.type.mockReturnValue(response);

  const host = {
    switchToHttp: () => ({
      getResponse: () => response as unknown as Response,
      getRequest: () => request as RequestWithId,
    }),
  } as unknown as ArgumentsHost;

  return { host, response };
}

describe('HttpExceptionFilter', () => {
  let write: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    write = vi
      .spyOn(process.stdout, 'write')
      .mockImplementation(() => true);
  });

  afterEach(() => {
    write.mockRestore();
  });

  it('writes an RFC 9457 response and logs a correlation id for a 500', () => {
    const filter = new HttpExceptionFilter();
    const { host, response } = createHost({
      originalUrl: '/tasks',
      method: 'GET',
      requestId: 'req-1',
    });

    filter.catch(new Error('boom'), host);

    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.type).toHaveBeenCalledWith('application/problem+json');
    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({ status: 500, instance: '/tasks' }),
    );
    expect(write).toHaveBeenCalledTimes(1);
    expect(String(write.mock.calls[0]?.[0])).toContain('"requestId":"req-1"');
  });

  it('does not log an expected 4xx exception', () => {
    const filter = new HttpExceptionFilter();
    const { host, response } = createHost({
      originalUrl: '/tasks',
      method: 'POST',
      requestId: 'req-2',
    });

    filter.catch(new BadRequestException('bad input'), host);

    expect(response.status).toHaveBeenCalledWith(400);
    expect(write).not.toHaveBeenCalled();
  });
});
