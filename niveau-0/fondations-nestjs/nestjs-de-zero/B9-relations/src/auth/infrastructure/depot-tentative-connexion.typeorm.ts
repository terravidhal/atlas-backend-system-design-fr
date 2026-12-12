import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThanOrEqual, Repository } from 'typeorm';
import { TentativeConnexion } from '../../base-de-donnees/entites/tentative-connexion.entity.js';
import type { DepotTentativeConnexion } from '../domain/depot-tentative-connexion.js';

// Adaptateur TypeORM du compteur d'échecs.
@Injectable()
export class DepotTentativeConnexionTypeOrm
  implements DepotTentativeConnexion
{
  constructor(
    @InjectRepository(TentativeConnexion)
    private readonly depot: Repository<TentativeConnexion>,
  ) {}

  compterEchecsRecents(cleEmail: string, depuis: Date): Promise<number> {
    return this.depot.count({
      where: {
        cleEmail,
        creeLe: MoreThanOrEqual(depuis),
      },
    });
  }

  async enregistrerEchec(cleEmail: string): Promise<void> {
    await this.depot.save(this.depot.create({ cleEmail }));
  }

  async reinitialiser(cleEmail: string): Promise<void> {
    await this.depot.delete({ cleEmail });
  }
}
