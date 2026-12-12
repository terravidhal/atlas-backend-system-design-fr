import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { SanteModule } from './sante/sante.module.js';

// Le module racine est le point de départ de l'application.
// Un module n'est actif que s'il est importé ici : c'est le piège classique
// quand une route renvoie 404 alors que le contrôleur existe.
@Module({
  imports: [SanteModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
