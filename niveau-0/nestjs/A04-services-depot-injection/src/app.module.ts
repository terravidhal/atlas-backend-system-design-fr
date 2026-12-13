import { Module } from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { creerValidationPipe } from './common/validation.pipe.js';
import { NotesModule } from './notes/notes.module.js';
import { SanteModule } from './sante/sante.module.js';

// Le module racine est le point de départ de l'application.
// Un module n'est actif que s'il est importé ici : c'est le piège classique
// quand une route renvoie 404 alors que le contrôleur existe.
@Module({
  imports: [SanteModule, NotesModule],
  controllers: [AppController],
  providers: [
    AppService,
    {
      // APP_PIPE branche le pipe au niveau global. Le déclarer ici plutôt que
      // dans main.ts permet aux tests e2e d'importer AppModule et d'obtenir
      // exactement la même validation que le serveur réel.
      provide: APP_PIPE,
      useFactory: creerValidationPipe,
    },
  ],
})
export class AppModule {}
