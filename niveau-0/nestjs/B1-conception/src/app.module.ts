import { Module } from '@nestjs/common';
import { SanteModule } from './sante/sante.module.js';

// Le module racine est le point de départ de l'application.
// Un module n'est actif que s'il est importé ici : c'est le piège classique
// quand une route renvoie 404 alors que le contrôleur existe.
//
// B1 est volontairement vide : il n'y a pas encore de base de données,
// pas de service métier et pas d'authentification. Le squelette sert à
// prouver que l'application démarre et que l'outillage est prêt.
@Module({
  imports: [SanteModule],
})
export class AppModule {}
