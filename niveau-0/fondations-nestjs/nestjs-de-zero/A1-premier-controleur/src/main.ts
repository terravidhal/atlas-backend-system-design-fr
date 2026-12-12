import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

// NestFactory crée l'application à partir du module racine.
// On écoute sur 3000 par défaut, et sur PORT si la variable existe.
async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  await app.listen(process.env.PORT ?? 3000);
}

await bootstrap();
