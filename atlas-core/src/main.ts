import 'reflect-metadata';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { JsonLogger } from './common/logging/json-logger.js';
import { configureApplication } from './config/application.js';

// The entry point contains no business rule: it starts the application and
// wires the shared configuration (validation, errors, access log). The port
// comes from validated configuration, not from a scattered `process.env`.
async function bootstrap(): Promise<void> {
  const logger = new JsonLogger();
  const app = await NestFactory.create(AppModule, { logger });

  configureApplication(app);

  // On SIGTERM (docker stop) Nest closes open connections before exiting.
  // Without this, a redeploy can cut a request in flight.
  app.enableShutdownHooks();

  const config = app.get(ConfigService);
  const port = config.getOrThrow<number>('application.port');
  const name = config.getOrThrow<string>('application.name');
  const environment = config.getOrThrow<string>('application.environment');

  await app.listen(port);

  // Only non-sensitive information is logged. The database URL, passwords and
  // tokens must never appear here.
  logger.log(`${name} listening on port ${port} (${environment}).`, 'Bootstrap');
}

await bootstrap();
