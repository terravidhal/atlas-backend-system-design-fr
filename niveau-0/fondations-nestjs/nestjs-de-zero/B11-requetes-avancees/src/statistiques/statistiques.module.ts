import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Categorie } from '../base-de-donnees/entites/categorie.entity.js';
import { Materiel } from '../base-de-donnees/entites/materiel.entity.js';
import { DEPOT_STATISTIQUES } from './domain/depot-statistiques.js';
import { DepotStatistiquesTypeOrm } from './infrastructure/depot-statistiques.typeorm.js';
import { StatistiquesController } from './statistiques.controller.js';
import { StatistiquesService } from './statistiques.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Materiel, Categorie])],
  controllers: [StatistiquesController],
  providers: [
    StatistiquesService,
    { provide: DEPOT_STATISTIQUES, useClass: DepotStatistiquesTypeOrm },
  ],
})
export class StatistiquesModule {}
