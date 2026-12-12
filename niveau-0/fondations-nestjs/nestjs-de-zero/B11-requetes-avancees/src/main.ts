import 'reflect-metadata';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configurerApplication } from './config/application.js';

// Le point d'entrée ne contient aucune règle métier : il démarre l'application
// et branche la configuration commune (validation, sérialisation, erreurs).
// Le port vient de la configuration validée, pas d'un `process.env` dispersé.
async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  configurerApplication(app);

  const config = app.get(ConfigService);
  const port = config.getOrThrow<number>('application.port');

  await app.listen(port);
}

await bootstrap();
