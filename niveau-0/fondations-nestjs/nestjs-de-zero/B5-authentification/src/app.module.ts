import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module.js';
import { BaseDeDonneesModule } from './base-de-donnees/base-de-donnees.module.js';
import { CatalogueModule } from './catalogue/catalogue.module.js';
import { SanteModule } from './sante/sante.module.js';
import { UtilisateursModule } from './utilisateurs/utilisateurs.module.js';

// B5 garde les modules de B4 et ajoute l'authentification : connexion,
// session serveur, routes protégées et déconnexion.
@Module({
  imports: [
    BaseDeDonneesModule,
    SanteModule,
    CatalogueModule,
    UtilisateursModule,
    AuthModule,
  ],
})
export class AppModule {}
