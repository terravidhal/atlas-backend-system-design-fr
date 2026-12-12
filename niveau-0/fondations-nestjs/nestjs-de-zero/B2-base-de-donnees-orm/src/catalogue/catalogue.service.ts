import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  DEPOT_MATERIEL,
  type DepotMateriel,
  type MaterielVue,
} from './domain/depot-materiel.js';

@Injectable()
export class CatalogueService {
  constructor(
    @Inject(DEPOT_MATERIEL)
    private readonly depot: DepotMateriel,
  ) {}

  listerMateriels(): Promise<MaterielVue[]> {
    return this.depot.listerVisibles();
  }

  async trouverMateriel(id: number): Promise<MaterielVue> {
    const materiel = await this.depot.trouverVisibleParId(id);

    if (!materiel) {
      throw new NotFoundException(`Aucun matériel visible avec l'identifiant ${id}.`);
    }

    return materiel;
  }
}
