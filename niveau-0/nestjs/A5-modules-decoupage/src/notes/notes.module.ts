import { Module } from '@nestjs/common';
import { EtiquettesModule } from '../etiquettes/etiquettes.module.js';
import { PartageModule } from '../partage/partage.module.js';
import { DEPOT_NOTES } from './depot-notes.js';
import { DepotNotesMemoire } from './depot-notes.memoire.js';
import { NotesController } from './notes.controller.js';
import { NotesService } from './notes.service.js';

// NotesModule importe ce qu'il utilise :
// - PartageModule pour HorlogeService ;
// - EtiquettesModule pour EtiquettesService.
//
// Il ne recopie pas ces providers dans ses `providers` : il consomme les
// exports des autres modules. C'est la règle des frontières NestJS.
@Module({
  imports: [PartageModule, EtiquettesModule],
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
