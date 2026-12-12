import 'reflect-metadata';
import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { creerPipeValidation } from './config/validation.js';

// Le point d'entrée ne contient aucune règle métier : il démarre l'application.
async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  // Toutes les routes passent par le même pipe de validation.
  app.useGlobalPipes(creerPipeValidation());

  await app.listen(process.env.PORT ?? 3000);
}

await bootstrap();
