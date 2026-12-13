import { Controller, Get } from '@nestjs/common';
import type { EtatDisponibilite } from './sante.service.js';
import { SanteService } from './sante.service.js';

@Controller('sante')
export class SanteController {
  constructor(private readonly sante: SanteService) {}

  // Sonde de vie : elle ne dépend d'aucune ressource externe. Si elle répond,
  // le processus Nest écoute et peut servir du trafic.
  @Get()
  verifier(): { statut: string } {
    return { statut: 'ok' };
  }

  // Sonde de disponibilité : elle vérifie PostgreSQL. Un orchestrateur ne
  // dirige le trafic vers l'instance que si cette route répond 200.
  @Get('pret')
  pret(): Promise<EtatDisponibilite> {
    return this.sante.verifierDisponibilite();
  }
}
