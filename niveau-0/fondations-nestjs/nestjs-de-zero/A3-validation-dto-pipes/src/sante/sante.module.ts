import { Module } from '@nestjs/common';
import { SanteController } from './sante.controller.js';

// Un module regroupe ce qui va ensemble : ici, le contrôleur de santé.
// Plus tard, il contiendra aussi les services et les dépôts du même domaine.
@Module({
  controllers: [SanteController],
})
export class SanteModule {}
