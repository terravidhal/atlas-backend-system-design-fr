import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Clic } from '../base-de-donnees/entites/clic.entity.js';
import { Etiquette } from '../base-de-donnees/entites/etiquette.entity.js';
import { Lien } from '../base-de-donnees/entites/lien.entity.js';
import { DEPOT_STATISTIQUES } from './domain/depot-statistiques.js';
import { DepotStatistiquesTypeOrm } from './infrastructure/depot-statistiques.typeorm.js';
import { StatistiquesController } from './statistiques.controller.js';
import { StatistiquesService } from './statistiques.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Lien, Clic, Etiquette])],
  controllers: [StatistiquesController],
  providers: [
    StatistiquesService,
    { provide: DEPOT_STATISTIQUES, useClass: DepotStatistiquesTypeOrm },
  ],
})
export class StatistiquesModule {}
