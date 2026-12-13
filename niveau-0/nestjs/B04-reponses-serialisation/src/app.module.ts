import { Module } from '@nestjs/common';
import { BaseDeDonneesModule } from './base-de-donnees/base-de-donnees.module.js';
import { CatalogueModule } from './catalogue/catalogue.module.js';
import { SanteModule } from './sante/sante.module.js';
import { UtilisateursModule } from './utilisateurs/utilisateurs.module.js';

// B4 garde les modules de B3 et ajoute la configuration des réponses dans
// `main.ts` et dans les tests. L'authentification (B5) reste absente : on peut
// créer et lire un compte, mais pas encore se connecter.
@Module({
  imports: [
    BaseDeDonneesModule,
    SanteModule,
    CatalogueModule,
    UtilisateursModule,
  ],
})
export class AppModule {}
