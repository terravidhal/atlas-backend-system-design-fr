import 'reflect-metadata';
import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configurerApplication } from './config/application.js';

// Le point d'entrée ne contient aucune règle métier : il démarre l'application
// et branche la configuration commune (validation, sérialisation, erreurs).
async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  configurerApplication(app);

  await app.listen(process.env.PORT ?? 3000);
}

await bootstrap();
