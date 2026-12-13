import { Module } from '@nestjs/common';
import { SanteController } from './sante.controller.js';

// Un module regroupe ce qui va ensemble : ici, le contrôleur de santé.
// Plus tard, les modules identite, catalogue, emprunt et moderation
// viendront à côté, chacun avec sa propre frontière.
@Module({
  controllers: [SanteController],
})
export class SanteModule {}
