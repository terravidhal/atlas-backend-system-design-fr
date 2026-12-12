import 'reflect-metadata';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { JsonLogger } from './common/logging/json-logger.js';
import { configureApplication } from './config/application.js';
import { LifecycleService } from './lifecycle/lifecycle.service.js';

const SHUTDOWN_SIGNALS = ['SIGTERM', 'SIGINT'] as const;

function sleep(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}

// The entry point contains no business rule: it starts the application and
// wires the shared configuration (validation, errors, access log). The port
// comes from validated configuration, not from a scattered `process.env`.
async function bootstrap(): Promise<void> {
  const logger = new JsonLogger();
  const app = await NestFactory.create(AppModule, { logger });

  configureApplication(app);

  const config = app.get(ConfigService);
  const lifecycle = app.get(LifecycleService);
  const port = config.getOrThrow<number>('application.port');
  const name = config.getOrThrow<string>('application.name');
  const environment = config.getOrThrow<string>('application.environment');
  const drainDelayMs = config.getOrThrow<number>('shutdown.drainDelayMs');
  const drainTimeoutMs = config.getOrThrow<number>('shutdown.drainTimeoutMs');

  // Step 1: a SIGTERM must not cut a request. The sequence is:
  //   1. flip readiness to 503 so the load balancer stops sending new traffic;
  //   2. wait `drainDelayMs` for the balancer's health check to see it;
  //   3. wait for the requests already in flight, up to `drainTimeoutMs`;
  //   4. only then close the HTTP server and the database pool.
  // We do not call `enableShutdownHooks()`: it would close the server
  // immediately on the same signal and skip steps 1-3.
  let shuttingDown = false;
  const shutdown = async (signal: (typeof SHUTDOWN_SIGNALS)[number]) => {
    if (shuttingDown) {
      return;
    }

    shuttingDown = true;
    lifecycle.startDraining();

    logger.log(
      `Received ${signal}: readiness now returns 503; waiting ${drainDelayMs} ms for the load balancer to remove this instance.`,
      'Bootstrap',
    );

    await sleep(drainDelayMs);

    const inFlightAtSignal = lifecycle.activeRequests;
    const idle = await lifecycle.waitForIdle(drainTimeoutMs);

    if (idle) {
      logger.log(
        `Drain complete: ${inFlightAtSignal} request(s) were in flight when the signal arrived.`,
        'Bootstrap',
      );
    } else {
      logger.warn(
        `Drain timed out after ${drainTimeoutMs} ms with ${lifecycle.activeRequests} request(s) still in flight; closing anyway.`,
        'Bootstrap',
      );
    }

    try {
      await app.close();
    } catch (error) {
      logger.error(
        'Error while closing the application.',
        error instanceof Error ? error.stack : String(error),
        'Bootstrap',
      );
    }

    process.exit(0);
  };

  for (const signal of SHUTDOWN_SIGNALS) {
    process.once(signal, () => {
      void shutdown(signal);
    });
  }

  await app.listen(port);

  // Only non-sensitive information is logged. The database URL, passwords and
  // tokens must never appear here.
  logger.log(`${name} listening on port ${port} (${environment}).`, 'Bootstrap');
}

await bootstrap();
