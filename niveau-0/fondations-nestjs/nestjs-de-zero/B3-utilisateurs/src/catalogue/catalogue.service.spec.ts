import { NotFoundException } from '@nestjs/common';
import { CatalogueService } from './catalogue.service.js';
import type {
  DepotMateriel,
  MaterielVue,
} from './domain/depot-materiel.js';

// Doublure de test : elle respecte le contrat du dépôt, sans base de données.
class DepotMaterielFake implements DepotMateriel {
  constructor(private readonly donnees: MaterielVue[]) {}

  async listerVisibles(): Promise<MaterielVue[]> {
    return this.donnees;
  }

  async trouverVisibleParId(id: number): Promise<MaterielVue | null> {
    return this.donnees.find((materiel) => materiel.id === id) ?? null;
  }
}

const perceuse: MaterielVue = {
  id: 1,
  proprietaireId: 10,
  nom: 'Perceuse',
  etat: 'bon',
  description: 'Avec sa boîte.',
  creeLe: new Date('2026-12-04T10:00:00Z'),
};

describe('CatalogueService', () => {
  it('renvoie les matériels fournis par le dépôt', async () => {
    const service = new CatalogueService(new DepotMaterielFake([perceuse]));

    await expect(service.listerMateriels()).resolves.toEqual([perceuse]);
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
