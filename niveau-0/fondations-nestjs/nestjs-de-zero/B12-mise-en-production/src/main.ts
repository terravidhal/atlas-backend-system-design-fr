import 'reflect-metadata';
import { Logger } from '@nestjs/common';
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

  // Sur SIGTERM (docker stop), Nest ferme les connexions ouvertes avant de
  // quitter. Sans cela, un redéploiement peut couper une requête en cours.
  app.enableShutdownHooks();

  const config = app.get(ConfigService);
  const port = config.getOrThrow<number>('application.port');
  const nom = config.getOrThrow<string>('application.nom');
  const environnement = config.getOrThrow<string>(
    'application.environnement',
  );

  await app.listen(port);

  // On journalise uniquement des informations non sensibles. L'URL de la base,
  // les mots de passe et les jetons ne doivent jamais apparaître ici.
  Logger.log(
    `${nom} écoute sur le port ${port} (${environnement}).`,
    'Bootstrap',
  );
}

await bootstrap();
