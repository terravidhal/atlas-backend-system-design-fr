import { Inject, Injectable } from '@nestjs/common';
import {
  DEPOT_STATISTIQUES,
  type DepotStatistiques,
  type StatistiquesLiens,
} from './domain/depot-statistiques.js';

@Injectable()
export class StatistiquesService {
  constructor(
    @Inject(DEPOT_STATISTIQUES)
    private readonly depot: DepotStatistiques,
  ) {}

  // Le service ne calcule rien lui-même : il expose le contrat du domaine.
  // Un futur cache ou une autre source de données pourra remplacer le dépôt
  // sans changer le contrôleur.
  calculerLiens(): Promise<StatistiquesLiens> {
    return this.depot.calculerLiens();
  }
}
