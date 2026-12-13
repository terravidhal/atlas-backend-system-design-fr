import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { ListerMaterielsDto } from './dto/lister-materiels.dto.js';
import {
  DEPOT_MATERIEL,
  type DepotMateriel,
  type MaterielVue,
} from './domain/depot-materiel.js';
import type { ResultatPagine } from './domain/resultat-pagine.js';

@Injectable()
export class CatalogueService {
  constructor(
    @Inject(DEPOT_MATERIEL)
    private readonly depot: DepotMateriel,
  ) {}

  async listerMateriels(
    pagination: ListerMaterielsDto,
  ): Promise<ResultatPagine<MaterielVue>> {
    const { elements, total } = await this.depot.listerVisibles(
      pagination.page,
      pagination.taille,
      pagination.categorie,
    );

    // Le nombre de pages est arrondi au-dessus : 5 éléments par page de 2
    // donnent 3 pages, pas 2.
    return {
      elements,
      pagination: {
        page: pagination.page,
        taille: pagination.taille,
        total,
        nombre_pages: Math.ceil(total / pagination.taille),
      },
    };
  }

  async trouverMateriel(id: number): Promise<MaterielVue> {
    const materiel = await this.depot.trouverVisibleParId(id);

    if (!materiel) {
      throw new NotFoundException(`Aucun matériel visible avec l'identifiant ${id}.`);
    }

    return materiel;
  }
}
