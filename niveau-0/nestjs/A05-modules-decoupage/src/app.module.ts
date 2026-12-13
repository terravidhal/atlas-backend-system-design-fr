import { Module } from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { creerValidationPipe } from './common/validation.pipe.js';
import { EtiquettesModule } from './etiquettes/etiquettes.module.js';
import { NotesModule } from './notes/notes.module.js';
import { SanteModule } from './sante/sante.module.js';

// Le module racine branche les domaines de l'application.
// PartageModule n'est pas listé ici : il est importé par les modules qui en
// ont besoin, ce qui garde la dépendance explicite et locale.
@Module({
  imports: [SanteModule, NotesModule, EtiquettesModule],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_PIPE,
      useFactory: creerValidationPipe,
    },
  ],
})
export class AppModule {}
