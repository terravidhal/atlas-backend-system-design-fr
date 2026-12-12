import { Module } from '@nestjs/common';
import { BaseDeDonneesModule } from './base-de-donnees/base-de-donnees.module.js';
import { CatalogueModule } from './catalogue/catalogue.module.js';
import { SanteModule } from './sante/sante.module.js';
import { UtilisateursModule } from './utilisateurs/utilisateurs.module.js';

// B3 ajoute la création de compte. L'authentification (B5) reste absente :
// on peut créer un utilisateur, mais pas encore se connecter.
@Module({
  imports: [
    BaseDeDonneesModule,
    SanteModule,
    CatalogueModule,
    UtilisateursModule,
  ],
})
export class AppModule {}
