import { NotFoundException } from '@nestjs/common';
import { instanceToPlain } from 'class-transformer';
import type { Mock } from 'vitest';
import type { CreerUtilisateurDto } from './dto/creer-utilisateur.dto.js';
import type {
  UtilisateurDetail,
  UtilisateurVue,
} from './domain/depot-utilisateur.js';
import { UtilisateursController } from './utilisateurs.controller.js';
import type { UtilisateursService } from './utilisateurs.service.js';

const VUE: UtilisateurVue = {
  id: 4,
  email: 'camille@exemple.test',
  nom: 'Camille',
      role: 'utilisateur',
  statut: 'actif',
  creeLe: new Date('2026-12-05T10:00:00Z'),
};

const DETAIL: UtilisateurDetail = {
  ...VUE,
  motDePasseHash: '$argon2id$v=19$m=19456,t=2,p=1$sel$empreinte-secrete',
};

function creerService(): {
  service: UtilisateursService;
  creer: Mock;
  trouverProfil: Mock;
  lister: Mock;
} {
  const creer = vi.fn().mockResolvedValue(VUE);
  const trouverProfil = vi.fn().mockResolvedValue(DETAIL);
  const lister = vi
    .fn()
    .mockResolvedValue({ elements: [VUE], total: 1 });

  return {
    service: { creer, trouverProfil, lister } as unknown as UtilisateursService,
    creer,
    trouverProfil,
    lister,
  };
}

function dto(): CreerUtilisateurDto {
  return {
    email: 'camille@exemple.test',
    nom: 'Camille',
    mot_de_passe: 'un-mot-de-passe-de-12-caracteres',
  } as CreerUtilisateurDto;
}

describe('UtilisateursController', () => {
  it('renvoie la forme publique après une création', async () => {
    // Arrange
    const { service, creer } = creerService();
    const controller = new UtilisateursController(service);
    const corps = dto();

    // Act
    const resultat = await controller.creer(corps);
    const json = instanceToPlain(resultat);

    // Assert
    expect(creer).toHaveBeenCalledWith(corps);
    expect(json).toEqual({
      id: 4,
      email: 'camille@exemple.test',
      nom: 'Camille',
  role: 'utilisateur',
      statut: 'actif',
      cree_le: '2026-12-05T10:00:00.000Z',
    });
  });

  it('retire le hash même quand le service renvoie le détail interne', async () => {
    // Arrange
    const { service, trouverProfil } = creerService();
    const controller = new UtilisateursController(service);

    // Act
    const resultat = await controller.lire(4);
    const json = instanceToPlain(resultat);

    // Assert
    expect(trouverProfil).toHaveBeenCalledWith(4);
    expect(json).not.toHaveProperty('motDePasseHash');
    expect(JSON.stringify(json)).not.toContain('empreinte-secrete');
  });

  it('laisse remonter le 404 du service', async () => {
    // Arrange
    const { service, trouverProfil } = creerService();
    const erreur = new NotFoundException('Aucun utilisateur avec 999.');
    trouverProfil.mockRejectedValue(erreur);
    const controller = new UtilisateursController(service);

    // Act
    const resultat = await controller.lire(999).catch((e: unknown) => e);

    // Assert
    expect(resultat).toBe(erreur);
  });

  it('liste les comptes sans laisser sortir le hash', async () => {
    // Arrange
    const { service, lister } = creerService();
    const controller = new UtilisateursController(service);

    // Act
    const resultat = await controller.lister({ page: 1, taille: 10 });
    const json = JSON.stringify(resultat);

    // Assert
    expect(lister).toHaveBeenCalledWith(1, 10);
    expect(resultat.pagination).toEqual({
      page: 1,
      taille: 10,
      total: 1,
      nombre_pages: 1,
    });
    expect(json).not.toContain('empreinte-secrete');
    expect(json).not.toContain('motDePasseHash');
  });
});
