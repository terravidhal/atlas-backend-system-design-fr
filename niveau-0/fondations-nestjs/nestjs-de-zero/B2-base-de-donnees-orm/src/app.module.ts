import { Module } from '@nestjs/common';
import { BaseDeDonneesModule } from './base-de-donnees/base-de-donnees.module.js';
import { CatalogueModule } from './catalogue/catalogue.module.js';
import { SanteModule } from './sante/sante.module.js';

// B2 ajoute la base de données et un premier module métier en lecture.
// L'identité (B3) et l'authentification (B5) restent volontairement absentes.
@Module({
  imports: [BaseDeDonneesModule, SanteModule, CatalogueModule],
})
export class AppModule {}
