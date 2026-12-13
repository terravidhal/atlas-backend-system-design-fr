import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module.js';
import { Clic } from '../base-de-donnees/entites/clic.entity.js';
import { Etiquette } from '../base-de-donnees/entites/etiquette.entity.js';
import { Lien } from '../base-de-donnees/entites/lien.entity.js';
import { DEPOT_LIEN } from './domain/depot-lien.js';
import { DepotLienTypeOrm } from './infrastructure/depot-lien.typeorm.js';
import { LiensController } from './liens.controller.js';
import { LiensService } from './liens.service.js';
import { RedirectionController } from './redirection.controller.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Lien, Clic, Etiquette]),
    // `GardeSession` est fournie par AuthModule ; l'importer rend la garde
    // disponible pour les routes protégées de ce module.
    AuthModule,
  ],
  controllers: [LiensController, RedirectionController],
  providers: [
    LiensService,
    { provide: DEPOT_LIEN, useClass: DepotLienTypeOrm },
  ],
  exports: [LiensService],
})
export class LiensModule {}
