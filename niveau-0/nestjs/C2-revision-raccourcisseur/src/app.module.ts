import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module.js';
import { BaseDeDonneesModule } from './base-de-donnees/base-de-donnees.module.js';
import { configuration } from './config/configuration.js';
import {
  fichiersEnvironnement,
  validerEnvironnement,
} from './config/environnement.js';
import { LiensModule } from './liens/liens.module.js';
import { SanteModule } from './sante/sante.module.js';
import { StatistiquesModule } from './statistiques/statistiques.module.js';
import { UtilisateursModule } from './utilisateurs/utilisateurs.module.js';

// La configuration est globale, donc tous les modules peuvent lire
// `ConfigService` sans réimporter `ConfigModule`. `validate` s'exécute avant le
// démarrage : une variable absente ou invalide arrête l'application.
//
// L'ordre des modules compte pour les routes : `/sante`, `/utilisateurs`,
// `/sessions` et `/liens` sont enregistrés avant le contrôleur de redirection
// `/:code`, qui capture un seul segment.
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      envFilePath: fichiersEnvironnement(),
      validate: validerEnvironnement,
      load: [configuration],
    }),
    BaseDeDonneesModule,
    SanteModule,
    UtilisateursModule,
    AuthModule,
    LiensModule,
    StatistiquesModule,
  ],
})
export class AppModule {}
