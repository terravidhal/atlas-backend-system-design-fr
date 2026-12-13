import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module.js';
import { BaseDeDonneesModule } from './base-de-donnees/base-de-donnees.module.js';
import { CatalogueModule } from './catalogue/catalogue.module.js';
import { configuration } from './config/configuration.js';
import {
  fichiersEnvironnement,
  validerEnvironnement,
} from './config/environnement.js';
import { SanteModule } from './sante/sante.module.js';
import { StatistiquesModule } from './statistiques/statistiques.module.js';
import { UtilisateursModule } from './utilisateurs/utilisateurs.module.js';

// B8 ajoute une seule brique : la configuration. Elle est globale, donc tous
// les modules peuvent lire `ConfigService` sans réimporter `ConfigModule`.
// `validate` s'exécute avant le démarrage : une variable absente ou invalide
// arrête l'application avec un message précis.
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
    CatalogueModule,
    StatistiquesModule,
    UtilisateursModule,
    AuthModule,
  ],
})
export class AppModule {}
