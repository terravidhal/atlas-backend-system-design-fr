import { Module } from '@nestjs/common';
import { DEPOT_NOTES } from './depot-notes.js';
import { DepotNotesMemoire } from './depot-notes.memoire.js';
import { NotesController } from './notes.controller.js';
import { NotesService } from './notes.service.js';

// Le module « notes » assemble les trois rôles du chapitre :
// - le contrôleur traduit HTTP en appels de service ;
// - le service porte les règles du cas d'usage ;
// - le dépôt stocke les données.
//
// `providers` enregistre les classes dans le conteneur d'injection.
// Le provider avec `provide`/`useClass` dit : « quand quelqu'un demande
// DEPOT_NOTES, construis un DepotNotesMemoire ».
@Module({
  controllers: [NotesController],
  providers: [
    NotesService,
    {
      provide: DEPOT_NOTES,
      useClass: DepotNotesMemoire,
    },
  ],
})
export class NotesModule {}
