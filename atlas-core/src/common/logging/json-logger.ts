import type { LoggerService } from '@nestjs/common';

type LogLevel = 'info' | 'warn' | 'error' | 'debug';

// Minimal JSON logger. It writes one JSON object per line to stdout so an
// aggregator can parse it. It never prints request bodies, headers or tokens:
// a log must not become a data leak.
export class JsonLogger implements LoggerService {
  log(message: unknown, context?: string): void {
    this.write('info', message, context);
  }

  error(message: unknown, stack?: string, context?: string): void {
    this.write('error', message, context, stack);
  }

  warn(message: unknown, context?: string): void {
    this.write('warn', message, context);
  }

  debug(message: unknown, context?: string): void {
    this.write('debug', message, context);
  }

  verbose(message: unknown, context?: string): void {
    this.write('debug', message, context);
  }

  private write(
    level: LogLevel,
    message: unknown,
    context?: string,
    stack?: string,
  ): void {
    const entry: Record<string, unknown> = {
      timestamp: new Date().toISOString(),
      level,
      type: 'application',
      context: context ?? null,
      message: normalizeMessage(message),
    };

    if (stack) {
      entry.stack = stack;
    }

    process.stdout.write(`${JSON.stringify(entry)}\n`);
  }
}

function normalizeMessage(message: unknown): unknown {
  if (message instanceof Error) {
    return message.message;
  }

  return message;
}
