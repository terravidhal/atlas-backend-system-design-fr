import { NotFoundException } from '@nestjs/common';
import type { Mock } from 'vitest';
import type {
  RequeteAuthentifiee,
  SessionActive,
} from '../auth/domain/session.js';
import { CatalogueController } from './catalogue.controller.js';
import type { CatalogueService } from './catalogue.service.js';
import type { CreerMaterielDto } from './dto/creer-materiel.dto.js';
import type { ListerMaterielsDto } from './dto/lister-materiels.dto.js';
import type { ModifierMaterielDto } from './dto/modifier-materiel.dto.js';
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
  creerMateriel: Mock;
  modifierMateriel: Mock;
  supprimerMateriel: Mock;
} {
  const listerMateriels = vi.fn().mockResolvedValue({
    elements: [PERCEUSE],
    pagination: { page: 1, taille: 10, total: 1, nombre_pages: 1 },
  });
  const trouverMateriel = vi.fn().mockResolvedValue(PERCEUSE);
  const creerMateriel = vi.fn().mockResolvedValue(PERCEUSE);
  const modifierMateriel = vi.fn().mockResolvedValue(PERCEUSE);
  const supprimerMateriel = vi.fn().mockResolvedValue(undefined);

  return {
    service: {
      listerMateriels,
      trouverMateriel,
      creerMateriel,
      modifierMateriel,
      supprimerMateriel,
    } as unknown as CatalogueService,
    listerMateriels,
    trouverMateriel,
    creerMateriel,
    modifierMateriel,
    supprimerMateriel,
  };
}

const SESSION: SessionActive = {
  jeton: 'jeton',
  expireLe: new Date('2026-12-06T20:00:00Z'),
  utilisateur: {
    id: 10,
    email: 'camille@exemple.test',
    nom: 'Camille',
    role: 'utilisateur',
    statut: 'actif',
    creeLe: new Date('2026-12-06T10:00:00Z'),
  },
};

function requete(): RequeteAuthentifiee {
  return { sessionActive: SESSION } as unknown as RequeteAuthentifiee;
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

  it('publie au nom de l’utilisateur de la session', async () => {
    const { service, creerMateriel } = creerService();
    const controller = new CatalogueController(service);
    const dto: CreerMaterielDto = { nom: 'Scie', etat: 'bon' };

    const resultat = await controller.creer(dto, requete());

    expect(creerMateriel).toHaveBeenCalledWith(SESSION.utilisateur, dto);
    expect(resultat).toMatchObject({ id: 1, nom: 'Perceuse' });
  });

  it('transmet la session et le corps à la modification', async () => {
    const { service, modifierMateriel } = creerService();
    const controller = new CatalogueController(service);
    const dto: ModifierMaterielDto = { etat: 'neuf' };

    const resultat = await controller.modifier(1, dto, requete());

    expect(modifierMateriel).toHaveBeenCalledWith(
      1,
      SESSION.utilisateur,
      dto,
    );
    expect(resultat.id).toBe(1);
  });

  it('transmet la session à la suppression', async () => {
    const { service, supprimerMateriel } = creerService();
    const controller = new CatalogueController(service);

    await controller.supprimer(1, requete());

    expect(supprimerMateriel).toHaveBeenCalledWith(1, SESSION.utilisateur);
  });

  it('échoue clairement si la session manque sur une route protégée', async () => {
    const { service } = creerService();
    const controller = new CatalogueController(service);

    await expect(
      controller.creer(
        { nom: 'Scie', etat: 'bon' },
        {} as RequeteAuthentifiee,
      ),
    ).rejects.toThrow(/GardeSession/);
  });
});
