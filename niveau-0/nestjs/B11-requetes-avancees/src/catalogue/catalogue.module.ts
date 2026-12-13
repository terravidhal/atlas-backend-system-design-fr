import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module.js';
import { CatalogueController } from './catalogue.controller.js';
import { CatalogueService } from './catalogue.service.js';
import { DEPOT_MATERIEL } from './domain/depot-materiel.js';
import { DepotMaterielTypeOrm } from './infrastructure/depot-materiel.typeorm.js';
import { Materiel } from '../base-de-donnees/entites/materiel.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Materiel]), AuthModule],
  controllers: [CatalogueController],
  providers: [
    CatalogueService,
    // Le service dépend du contrat ; le module choisit l'implémentation.
    { provide: DEPOT_MATERIEL, useClass: DepotMaterielTypeOrm },
  ],
})
export class CatalogueModule {}
