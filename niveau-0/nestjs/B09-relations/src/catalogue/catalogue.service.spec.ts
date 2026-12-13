import { NotFoundException } from '@nestjs/common';
import { CatalogueService } from './catalogue.service.js';
import type { ListerMaterielsDto } from './dto/lister-materiels.dto.js';
import type {
  DepotMateriel,
  MaterielVue,
  PageMateriels,
} from './domain/depot-materiel.js';

// Doublure de test : elle respecte le contrat du dépôt, sans base de données.
class DepotMaterielFake implements DepotMateriel {
  readonly appels: { page: number; taille: number; categorie?: string }[] = [];

  constructor(private readonly donnees: MaterielVue[]) {}

  async listerVisibles(
    page: number,
    taille: number,
    categorie?: string,
  ): Promise<PageMateriels> {
    this.appels.push({ page, taille, categorie });
    const filtrees = categorie
      ? this.donnees.filter((materiel) =>
          materiel.categories.some((c) => c.slug === categorie),
        )
      : this.donnees;
    const debut = (page - 1) * taille;

    return {
      elements: filtrees.slice(debut, debut + taille),
      total: filtrees.length,
    };
  }

  async trouverVisibleParId(id: number): Promise<MaterielVue | null> {
    return this.donnees.find((materiel) => materiel.id === id) ?? null;
  }
}

const perceuse: MaterielVue = {
  id: 1,
  proprietaireId: 10,
  proprietaire: { id: 10, nom: 'Camille' },
  nom: 'Perceuse',
  etat: 'bon',
  description: 'Avec sa boîte.',
  categories: [{ id: 1, nom: 'Outillage', slug: 'outillage' }],
  creeLe: new Date('2026-12-04T10:00:00Z'),
};

const echelle: MaterielVue = {
  id: 2,
  proprietaireId: 10,
  proprietaire: { id: 10, nom: 'Camille' },
  nom: 'Échelle',
  etat: 'bon',
  description: null,
  categories: [
    { id: 1, nom: 'Outillage', slug: 'outillage' },
    { id: 3, nom: 'Jardin', slug: 'jardin' },
  ],
  creeLe: new Date('2026-12-04T11:00:00Z'),
};

const raclette: MaterielVue = {
  id: 3,
  proprietaireId: 11,
  proprietaire: { id: 11, nom: 'Alex' },
  nom: 'Machine à raclette',
  etat: 'neuf',
  description: null,
  categories: [{ id: 2, nom: 'Cuisine', slug: 'cuisine' }],
  creeLe: new Date('2026-12-04T12:00:00Z'),
};

function pagination(
  page = 1,
  taille = 10,
  categorie?: string,
): ListerMaterielsDto {
  return { page, taille, categorie } as ListerMaterielsDto;
}

describe('CatalogueService', () => {
  it('pagine les matériels fournis par le dépôt', async () => {
    const service = new CatalogueService(
      new DepotMaterielFake([perceuse, echelle, raclette]),
    );

    const resultat = await service.listerMateriels(pagination(1, 2));

    expect(resultat.elements).toHaveLength(2);
    expect(resultat.pagination).toEqual({
      page: 1,
      taille: 2,
      total: 3,
      nombre_pages: 2,
    });
  });

  it('renvoie la dernière page partielle', async () => {
    const service = new CatalogueService(
      new DepotMaterielFake([perceuse, echelle, raclette]),
    );

    const resultat = await service.listerMateriels(pagination(2, 2));

    expect(resultat.elements.map((m) => m.nom)).toEqual([
      'Machine à raclette',
    ]);
  });

  it('transmet la catégorie au dépôt', async () => {
    const depot = new DepotMaterielFake([perceuse, echelle, raclette]);
    const service = new CatalogueService(depot);

    const resultat = await service.listerMateriels(
      pagination(1, 10, 'outillage'),
    );

    expect(depot.appels).toEqual([
      { page: 1, taille: 10, categorie: 'outillage' },
    ]);
    expect(resultat.elements.map((m) => m.nom)).toEqual([
      'Perceuse',
      'Échelle',
    ]);
    expect(resultat.pagination.total).toBe(2);
  });

  it('renvoie un matériel visible par son identifiant', async () => {
    const service = new CatalogueService(new DepotMaterielFake([perceuse]));

    await expect(service.trouverMateriel(1)).resolves.toEqual(perceuse);
  });

  it('lève NotFoundException quand le matériel est absent', async () => {
    const service = new CatalogueService(new DepotMaterielFake([perceuse]));

    await expect(service.trouverMateriel(999)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
