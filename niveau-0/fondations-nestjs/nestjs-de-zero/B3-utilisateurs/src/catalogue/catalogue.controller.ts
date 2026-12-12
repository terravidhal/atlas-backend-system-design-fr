import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { CatalogueService } from './catalogue.service.js';
import type { MaterielVue } from './domain/depot-materiel.js';

@Controller('materiels')
export class CatalogueController {
  constructor(private readonly catalogue: CatalogueService) {}

  // GET /materiels : lire les matériels visibles, c'est-à-dire non masqués.
  @Get()
  lister(): Promise<MaterielVue[]> {
    return this.catalogue.listerMateriels();
  }

  // GET /materiels/:id : lire une fiche précise.
  // ParseIntPipe refuse une valeur non entière avec un code 400.
  @Get(':id')
  lire(@Param('id', ParseIntPipe) id: number): Promise<MaterielVue> {
    return this.catalogue.trouverMateriel(id);
  }
}
