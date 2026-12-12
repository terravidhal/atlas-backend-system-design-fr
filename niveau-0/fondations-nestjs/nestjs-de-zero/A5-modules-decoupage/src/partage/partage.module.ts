import { Module } from '@nestjs/common';
import { HorlogeService } from './horloge.service.js';

// Un module partagé regroupe des providers utiles à plusieurs domaines.
//
// `providers` construit HorlogeService dans ce module.
// `exports` le rend visible aux modules qui importent PartageModule.
// Sans `exports`, un autre module ne pourrait pas l'injecter : le provider
// resterait privé.
@Module({
  providers: [HorlogeService],
  exports: [HorlogeService],
})
export class PartageModule {}
