import { Module } from '@nestjs/common';
import { PartageModule } from '../partage/partage.module.js';
import { DEPOT_ETIQUETTES } from './depot-etiquettes.js';
import { DepotEtiquettesMemoire } from './depot-etiquettes.memoire.js';
import { EtiquettesController } from './etiquettes.controller.js';
import { EtiquettesService } from './etiquettes.service.js';

// Le module des étiquettes est autonome : il possède son contrôleur, son
// service et son dépôt.
//
// `imports: [PartageModule]` rend HorlogeService visible dans ce module.
// `exports: [EtiquettesService]` permet au module des notes de l'injecter.
// Un provider non exporté resterait privé, même si son module est importé.
@Module({
  imports: [PartageModule],
  controllers: [EtiquettesController],
  providers: [
    EtiquettesService,
    {
      provide: DEPOT_ETIQUETTES,
      useClass: DepotEtiquettesMemoire,
    },
  ],
  exports: [EtiquettesService],
})
export class EtiquettesModule {}
