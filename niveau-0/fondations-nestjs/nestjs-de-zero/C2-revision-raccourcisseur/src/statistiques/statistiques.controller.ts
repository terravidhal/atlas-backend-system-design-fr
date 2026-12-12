import { Controller, Get } from '@nestjs/common';
import type { StatistiquesLiens } from './domain/depot-statistiques.js';
import { StatistiquesService } from './statistiques.service.js';

@Controller('statistiques')
export class StatistiquesController {
  constructor(private readonly statistiques: StatistiquesService) {}

  // GET /statistiques/liens : chiffres publics du raccourcisseur.
  // Aucune garde : ces agrégats ne contiennent aucune donnée personnelle.
  @Get('liens')
  async liens(): Promise<StatistiquesLiens> {
    return this.statistiques.calculerLiens();
  }
}
