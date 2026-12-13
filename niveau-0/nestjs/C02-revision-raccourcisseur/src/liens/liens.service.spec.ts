import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  GoneException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { UtilisateurVue } from '../utilisateurs/domain/depot-utilisateur.js';
import type {
  DepotLien,
  LienVue,
  StatistiquesLien,
} from './domain/depot-lien.js';
import { LiensService } from './liens.service.js';

const ID = '00000000-0000-4000-8000-000000000001';

const UTILISATEUR: UtilisateurVue = {
  id: 1,
  email: 'camille@exemple.test',
  nom: 'Camille',
  role: 'utilisateur',
  statut: 'actif',
  creeLe: new Date('2026-12-07T09:00:00Z'),
};

const ADMIN: UtilisateurVue = {
  ...UTILISATEUR,
  id: 2,
  email: 'morgan@exemple.test',
  nom: 'Morgan',
  role: 'admin',
};

const STATISTIQUES: StatistiquesLien = {
  totalClics: 3,
  premierClicLe: new Date('2026-12-07T10:00:00Z'),
  dernierClicLe: new Date('2026-12-07T11:00:00Z'),
};

function lienVue(partiel: Partial<LienVue> = {}): LienVue {
  return {
    id: ID,
    code: 'abcd1234',
    urlOriginale: 'https://example.com/',
    expireLe: null,
    supprimeLe: null,
    proprietaireId: 1,
    proprietaire: { id: 1, nom: 'Camille' },
    etiquettes: [],
    creeLe: new Date('2026-12-07T10:00:00Z'),
    ...partiel,
  };
}

interface Doublures {
  depot: DepotLien;
  lister: ReturnType<typeof vi.fn>;
  trouverVueParId: ReturnType<typeof vi.fn>;
  trouverParCode: ReturnType<typeof vi.fn>;
  trouverPourGestion: ReturnType<typeof vi.fn>;
  creer: ReturnType<typeof vi.fn>;
  modifier: ReturnType<typeof vi.fn>;
  supprimer: ReturnType<typeof vi.fn>;
  enregistrerClic: ReturnType<typeof vi.fn>;
  statistiquesLien: ReturnType<typeof vi.fn>;
  listerEtiquettes: ReturnType<typeof vi.fn>;
}

function creerDoublures(): Doublures {
  const lister = vi.fn();
  const trouverVueParId = vi.fn();
  const trouverParCode = vi.fn();
  const trouverPourGestion = vi.fn();
  const creer = vi.fn();
  const modifier = vi.fn();
  const supprimer = vi.fn();
  const enregistrerClic = vi.fn();
  const statistiquesLien = vi.fn();
  const listerEtiquettes = vi.fn();

  const depot = {
    lister,
    trouverVueParId,
    trouverParCode,
    trouverPourGestion,
    creer,
    modifier,
    supprimer,
    enregistrerClic,
    statistiquesLien,
    listerEtiquettes,
  } as unknown as DepotLien;

  return {
    depot,
    lister,
    trouverVueParId,
    trouverParCode,
    trouverPourGestion,
    creer,
    modifier,
    supprimer,
    enregistrerClic,
    statistiquesLien,
    listerEtiquettes,
  };
}

describe('LiensService', () => {
  let doublures: Doublures;
  let service: LiensService;

  beforeEach(() => {
    doublures = creerDoublures();
    service = new LiensService(doublures.depot);
  });

  describe('creer', () => {
    it('crée un lien au nom de la session avec un alias', async () => {
      doublures.creer.mockResolvedValue(
        lienVue({ code: 'monlien1', etiquettes: [] }),
      );

      const vue = await service.creer(UTILISATEUR, {
        url_originale: 'https://example.com/article',
        code: 'monlien1',
        etiquettes: ['equipe'],
      });

      expect(vue.code).toBe('monlien1');
      expect(doublures.creer).toHaveBeenCalledWith({
        proprietaireId: 1,
        code: 'monlien1',
        urlOriginale: 'https://example.com/article',
        expireLe: null,
        etiquettes: ['equipe'],
      });
    });

    it('génère un code quand aucun alias n’est fourni', async () => {
      doublures.creer.mockImplementation(
        (donnees: { code: string }) =>
          Promise.resolve(lienVue({ code: donnees.code })),
      );

      const vue = await service.creer(UTILISATEUR, {
        url_originale: 'https://example.com/',
      });

      expect(vue.code).toMatch(/^[0-9a-z]{8}$/);
      expect(doublures.creer).toHaveBeenCalledTimes(1);
    });

    it('refuse un alias déjà pris avec 409', async () => {
      doublures.creer.mockRejectedValue({ code: '23505' });

      await expect(
        service.creer(UTILISATEUR, {
          url_originale: 'https://example.com/',
          code: 'monlien1',
        }),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('réessaie un code généré en collision', async () => {
      doublures.creer
        .mockRejectedValueOnce({ code: '23505' })
        .mockResolvedValueOnce(lienVue());

      await service.creer(UTILISATEUR, {
        url_originale: 'https://example.com/',
      });

      expect(doublures.creer).toHaveBeenCalledTimes(2);
    });

    it('renvoie 503 après cinq collisions de code généré', async () => {
      doublures.creer.mockRejectedValue({ code: '23505' });

      await expect(
        service.creer(UTILISATEUR, {
          url_originale: 'https://example.com/',
        }),
      ).rejects.toBeInstanceOf(ServiceUnavailableException);

      expect(doublures.creer).toHaveBeenCalledTimes(5);
    });

    it('laisse remonter une erreur qui n’est pas une collision', async () => {
      const erreur = new Error('panne de base');
      doublures.creer.mockRejectedValue(erreur);

      await expect(
        service.creer(UTILISATEUR, {
          url_originale: 'https://example.com/',
        }),
      ).rejects.toBe(erreur);
    });

    it('refuse une URL invalide avant le dépôt', async () => {
      await expect(
        service.creer(UTILISATEUR, {
          url_originale: 'javascript:alert(1)',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(doublures.creer).not.toHaveBeenCalled();
    });

    it('refuse une expiration passée', async () => {
      await expect(
        service.creer(UTILISATEUR, {
          url_originale: 'https://example.com/',
          expire_le: '2020-01-01T00:00:00Z',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('refuse un code réservé', async () => {
      await expect(
        service.creer(UTILISATEUR, {
          url_originale: 'https://example.com/',
          code: 'liens',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  it('liste avec la pagination calculée', async () => {
    doublures.lister.mockResolvedValue({ elements: [lienVue()], total: 11 });

    const resultat = await service.lister({
      page: 2,
      taille: 5,
      tri: 'recent',
    });

    expect(resultat.elements).toHaveLength(1);
    expect(resultat.pagination).toEqual({
      page: 2,
      taille: 5,
      total: 11,
      nombre_pages: 3,
    });
  });

  it('lit un lien avec ses statistiques', async () => {
    doublures.trouverVueParId.mockResolvedValue(lienVue());
    doublures.statistiquesLien.mockResolvedValue(STATISTIQUES);

    const resultat = await service.lire(ID);

    expect(resultat.lien.id).toBe(ID);
    expect(resultat.statistiques.totalClics).toBe(3);
  });

  it('renvoie 404 pour un lien absent', async () => {
    doublures.trouverVueParId.mockResolvedValue(null);

    await expect(service.lire(ID)).rejects.toBeInstanceOf(NotFoundException);
  });

  describe('modifier', () => {
    it('refuse un autre utilisateur avec 403 sans modifier', async () => {
      doublures.trouverPourGestion.mockResolvedValue({
        id: ID,
        proprietaireId: 99,
      });

      await expect(
        service.modifier(ID, UTILISATEUR, {
          url_originale: 'https://autre.example/',
        }),
      ).rejects.toBeInstanceOf(ForbiddenException);

      expect(doublures.modifier).not.toHaveBeenCalled();
    });

    it('refuse une modification vide', async () => {
      doublures.trouverPourGestion.mockResolvedValue({
        id: ID,
        proprietaireId: 1,
      });

      await expect(
        service.modifier(ID, UTILISATEUR, {}),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('modifie l’URL, efface l’expiration et remplace les étiquettes', async () => {
      doublures.trouverPourGestion.mockResolvedValue({
        id: ID,
        proprietaireId: 1,
      });
      doublures.modifier.mockResolvedValue(lienVue());

      await service.modifier(ID, UTILISATEUR, {
        url_originale: 'https://nouveau.example/',
        expire_le: null,
        etiquettes: ['equipe'],
      });

      expect(doublures.modifier).toHaveBeenCalledWith(ID, {
        urlOriginale: 'https://nouveau.example/',
        expireLe: null,
        etiquettes: ['equipe'],
      });
    });

    it('accepte une nouvelle date d’expiration future', async () => {
      doublures.trouverPourGestion.mockResolvedValue({
        id: ID,
        proprietaireId: 1,
      });
      doublures.modifier.mockResolvedValue(lienVue());

      await service.modifier(ID, UTILISATEUR, {
        expire_le: '2027-01-01T00:00:00Z',
      });

      expect(doublures.modifier).toHaveBeenCalledWith(ID, {
        expireLe: new Date('2027-01-01T00:00:00Z'),
      });
    });

    it('refuse une URL invalide', async () => {
      doublures.trouverPourGestion.mockResolvedValue({
        id: ID,
        proprietaireId: 1,
      });

      await expect(
        service.modifier(ID, UTILISATEUR, { url_originale: 'pas-une-url' }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('renvoie 404 quand le lien n’existe pas', async () => {
      doublures.trouverPourGestion.mockResolvedValue(null);

      await expect(
        service.modifier(ID, UTILISATEUR, {
          url_originale: 'https://example.com/',
        }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('supprimer', () => {
    it('supprime au nom du propriétaire', async () => {
      doublures.trouverPourGestion.mockResolvedValue({
        id: ID,
        proprietaireId: 1,
      });

      await service.supprimer(ID, UTILISATEUR);

      expect(doublures.supprimer).toHaveBeenCalledWith(ID);
    });

    it('laisse un administrateur supprimer le lien d’un autre', async () => {
      doublures.trouverPourGestion.mockResolvedValue({
        id: ID,
        proprietaireId: 1,
      });

      await service.supprimer(ID, ADMIN);

      expect(doublures.supprimer).toHaveBeenCalledWith(ID);
    });

    it('refuse un autre utilisateur', async () => {
      doublures.trouverPourGestion.mockResolvedValue({
        id: ID,
        proprietaireId: 99,
      });

      await expect(
        service.supprimer(ID, UTILISATEUR),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('renvoie 404 quand le lien n’existe pas', async () => {
      doublures.trouverPourGestion.mockResolvedValue(null);

      await expect(
        service.supprimer(ID, UTILISATEUR),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('rediriger', () => {
    it('refuse un code réservé sans toucher la base', async () => {
      await expect(service.rediriger('liens')).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(doublures.trouverParCode).not.toHaveBeenCalled();
    });

    it('refuse un code hors format sans toucher la base', async () => {
      await expect(service.rediriger('ABC')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('renvoie 404 pour un code inconnu', async () => {
      doublures.trouverParCode.mockResolvedValue(null);

      await expect(service.rediriger('abcd1234')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('redirige un lien actif et compte le clic', async () => {
      doublures.trouverParCode.mockResolvedValue(lienVue());

      const url = await service.rediriger('abcd1234');

      expect(url).toBe('https://example.com/');
      expect(doublures.enregistrerClic).toHaveBeenCalledWith(ID);
    });

    it('renvoie 410 pour un lien expiré sans compter', async () => {
      doublures.trouverParCode.mockResolvedValue(
        lienVue({ expireLe: new Date('2020-01-01T00:00:00Z') }),
      );

      await expect(service.rediriger('abcd1234')).rejects.toBeInstanceOf(
        GoneException,
      );
      expect(doublures.enregistrerClic).not.toHaveBeenCalled();
    });

    it('renvoie 410 pour un lien supprimé', async () => {
      doublures.trouverParCode.mockResolvedValue(
        lienVue({ supprimeLe: new Date('2026-12-07T10:00:00Z') }),
      );

      await expect(service.rediriger('abcd1234')).rejects.toBeInstanceOf(
        GoneException,
      );
    });

    it('redirige même si l’écriture du clic échoue', async () => {
      doublures.trouverParCode.mockResolvedValue(lienVue());
      doublures.enregistrerClic.mockRejectedValue(new Error('base lente'));

      await expect(service.rediriger('abcd1234')).resolves.toBe(
        'https://example.com/',
      );
    });
  });

  it('délègue la liste des étiquettes au dépôt', async () => {
    doublures.listerEtiquettes.mockResolvedValue([
      { id: 1, nom: 'equipe', slug: 'equipe' },
    ]);

    await expect(service.listerEtiquettes()).resolves.toEqual([
      { id: 1, nom: 'equipe', slug: 'equipe' },
    ]);
  });
});
