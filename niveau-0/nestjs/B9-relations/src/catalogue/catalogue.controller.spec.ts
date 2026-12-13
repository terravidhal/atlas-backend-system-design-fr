import { NotFoundException } from '@nestjs/common';
import type { Mock } from 'vitest';
import { CatalogueController } from './catalogue.controller.js';
import type { CatalogueService } from './catalogue.service.js';
import type { ListerMaterielsDto } from './dto/lister-materiels.dto.js';
import type { MaterielVue } from './domain/depot-materiel.js';

const PERCEUSE: MaterielVue = {
  id: 1,
  proprietaireId: 10,
  proprietaire: { id: 10, nom: 'Camille' },
  nom: 'Perceuse',
  etat: 'bon',
  description: 'Avec sa boîte.',
  categories: [{ id: 1, nom: 'Outillage', slug: 'outillage' }],
  creeLe: new Date('2026-12-04T10:00:00Z'),
};

function creerService(): {
  service: CatalogueService;
  listerMateriels: Mock;
  trouverMateriel: Mock;
} {
  const listerMateriels = vi.fn().mockResolvedValue({
    elements: [PERCEUSE],
    pagination: { page: 1, taille: 10, total: 1, nombre_pages: 1 },
  });
  const trouverMateriel = vi.fn().mockResolvedValue(PERCEUSE);

  return {
    service: { listerMateriels, trouverMateriel } as unknown as CatalogueService,
    listerMateriels,
    trouverMateriel,
  };
}

function pagination(): ListerMaterielsDto {
  return { page: 1, taille: 10 } as ListerMaterielsDto;
}

describe('CatalogueController', () => {
  it('met les matériels au format public, relations comprises', async () => {
    // Arrange
    const { service, listerMateriels } = creerService();
    const controller = new CatalogueController(service);
    const query = pagination();

    // Act
    const resultat = await controller.lister(query);

    // Assert
    expect(listerMateriels).toHaveBeenCalledWith(query);
    expect(resultat).toEqual({
      elements: [
        {
          id: 1,
          proprietaire_id: 10,
          proprietaire: { id: 10, nom: 'Camille' },
          nom: 'Perceuse',
          etat: 'bon',
          description: 'Avec sa boîte.',
          categories: [{ id: 1, nom: 'Outillage', slug: 'outillage' }],
          cree_le: '2026-12-04T10:00:00.000Z',
        },
      ],
      pagination: { page: 1, taille: 10, total: 1, nombre_pages: 1 },
    });
  });

  it('met une fiche au format public', async () => {
    // Arrange
    const { service, trouverMateriel } = creerService();
    const controller = new CatalogueController(service);

    // Act
    const resultat = await controller.lire(1);

    // Assert
    expect(trouverMateriel).toHaveBeenCalledWith(1);
    expect(resultat).toMatchObject({
      id: 1,
      proprietaire_id: 10,
      proprietaire: { id: 10, nom: 'Camille' },
      nom: 'Perceuse',
      categories: [{ id: 1, nom: 'Outillage', slug: 'outillage' }],
      cree_le: '2026-12-04T10:00:00.000Z',
    });
  });

  it('laisse remonter le 404 du service', async () => {
    // Arrange
    const { service, trouverMateriel } = creerService();
    const erreur = new NotFoundException('Aucun matériel visible.');
    trouverMateriel.mockRejectedValue(erreur);
    const controller = new CatalogueController(service);

    // Act
    const resultat = await controller.lire(999).catch((e: unknown) => e);

    // Assert
    expect(resultat).toBe(erreur);
  });
});
