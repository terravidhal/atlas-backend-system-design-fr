import { Controller, Get } from '@nestjs/common';
import type { StatistiquesMateriels } from './domain/depot-statistiques.js';
import { StatistiquesService } from './statistiques.service.js';

@Controller('statistiques')
export class StatistiquesController {
  constructor(private readonly statistiques: StatistiquesService) {}

  // GET /statistiques/materiels : chiffres publics du catalogue.
  // Aucune garde : ces agrégats ne contiennent aucune donnée personnelle.
  @Get('materiels')
  async materiels(): Promise<StatistiquesMateriels> {
    return this.statistiques.calculerMateriels();
  }
}
