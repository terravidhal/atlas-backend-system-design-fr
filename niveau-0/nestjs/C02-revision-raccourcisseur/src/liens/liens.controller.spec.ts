import type { Response } from 'express';
import type { RequeteAuthentifiee } from '../auth/domain/session.js';
import type { LienVue } from './domain/depot-lien.js';
import { LiensController } from './liens.controller.js';
import type { LiensService } from './liens.service.js';

const ID = '00000000-0000-4000-8000-000000000001';

const LIEN: LienVue = {
  id: ID,
  code: 'abcd1234',
  urlOriginale: 'https://example.com/',
  expireLe: null,
  supprimeLe: null,
  proprietaireId: 1,
  proprietaire: { id: 1, nom: 'Camille' },
  etiquettes: [{ id: 1, nom: 'equipe', slug: 'equipe' }],
  creeLe: new Date('2026-12-07T10:00:00Z'),
};

function requeteAuthentifiee(): RequeteAuthentifiee {
  return {
    sessionActive: {
      jeton: 'jeton',
      expireLe: new Date('2026-12-07T20:00:00Z'),
      utilisateur: {
        id: 1,
        email: 'camille@exemple.test',
        nom: 'Camille',
        role: 'utilisateur',
        statut: 'actif',
        creeLe: new Date('2026-12-07T09:00:00Z'),
      },
    },
  } as unknown as RequeteAuthentifiee;
}

function reponseMock(): {
  reponse: Response;
  setHeader: ReturnType<typeof vi.fn>;
} {
  const setHeader = vi.fn();

  return {
    reponse: { setHeader } as unknown as Response,
    setHeader,
  };
}

function serviceMock() {
  return {
    lister: vi.fn(),
    creer: vi.fn(),
    lire: vi.fn(),
    modifier: vi.fn(),
    supprimer: vi.fn(),
    listerEtiquettes: vi.fn(),
  };
}

describe('LiensController', () => {
  it('liste et expose les champs publics', async () => {
    const service = serviceMock();
    service.lister.mockResolvedValue({
      elements: [LIEN],
      pagination: { page: 1, taille: 10, total: 1, nombre_pages: 1 },
    });
    const controleur = new LiensController(
      service as unknown as LiensService,
    );

    const reponse = await controleur.lister({
      page: 1,
      taille: 10,
      tri: 'recent',
    });

    expect(reponse.pagination.total).toBe(1);
    expect(reponse.elements[0]).toMatchObject({
      id: ID,
      code: 'abcd1234',
      url_originale: 'https://example.com/',
      url_courte: 'https://sho.rt/abcd1234',
      statut: 'ACTIF',
      proprietaire_id: 1,
      cree_le: '2026-12-07T10:00:00.000Z',
    });
  });

  it('crée un lien et pose l’en-tête Location', async () => {
    const service = serviceMock();
    service.creer.mockResolvedValue(LIEN);
    const controleur = new LiensController(
      service as unknown as LiensService,
    );
    const { reponse, setHeader } = reponseMock();

    const resultat = await controleur.creer(
      { url_originale: 'https://example.com/' },
      requeteAuthentifiee(),
      reponse,
    );

    expect(resultat.id).toBe(ID);
    expect(setHeader).toHaveBeenCalledWith(
      'Location',
      `/liens/${ID}`,
    );
    expect(service.creer).toHaveBeenCalledWith(
      expect.objectContaining({ id: 1 }),
      { url_originale: 'https://example.com/' },
    );
  });

  it('liste les étiquettes', async () => {
    const service = serviceMock();
    service.listerEtiquettes.mockResolvedValue([
      { id: 1, nom: 'equipe', slug: 'equipe' },
    ]);
    const controleur = new LiensController(
      service as unknown as LiensService,
    );

    await expect(controleur.etiquettes()).resolves.toEqual({
      elements: [{ id: 1, nom: 'equipe', slug: 'equipe' }],
    });
  });

  it('lit un lien avec ses statistiques', async () => {
    const service = serviceMock();
    service.lire.mockResolvedValue({
      lien: LIEN,
      statistiques: {
        totalClics: 3,
        premierClicLe: new Date('2026-12-07T10:00:00Z'),
        dernierClicLe: new Date('2026-12-07T11:00:00Z'),
      },
    });
    const controleur = new LiensController(
      service as unknown as LiensService,
    );

    const reponse = await controleur.lire(ID);

    expect(reponse.total_clics).toBe(3);
    expect(reponse.premier_clic_le).toBe('2026-12-07T10:00:00.000Z');
    expect(reponse.dernier_clic_le).toBe('2026-12-07T11:00:00.000Z');
  });

  it('expose les dates d’expiration et de suppression non nulles', async () => {
    const service = serviceMock();
    service.lister.mockResolvedValue({
      elements: [
        {
          ...LIEN,
          expireLe: new Date('2027-01-01T00:00:00Z'),
          supprimeLe: new Date('2026-12-08T00:00:00Z'),
        },
      ],
      pagination: { page: 1, taille: 10, total: 1, nombre_pages: 1 },
    });
    const controleur = new LiensController(
      service as unknown as LiensService,
    );

    const reponse = await controleur.lister({
      page: 1,
      taille: 10,
      tri: 'recent',
    });

    expect(reponse.elements[0].expire_le).toBe('2027-01-01T00:00:00.000Z');
    expect(reponse.elements[0].supprime_le).toBe('2026-12-08T00:00:00.000Z');
    expect(reponse.elements[0].statut).toBe('SUPPRIME');
  });

  it('lit un lien sans clic', async () => {
    const service = serviceMock();
    service.lire.mockResolvedValue({
      lien: LIEN,
      statistiques: {
        totalClics: 0,
        premierClicLe: null,
        dernierClicLe: null,
      },
    });
    const controleur = new LiensController(
      service as unknown as LiensService,
    );

    const reponse = await controleur.lire(ID);

    expect(reponse.total_clics).toBe(0);
    expect(reponse.premier_clic_le).toBeNull();
    expect(reponse.dernier_clic_le).toBeNull();
  });

  it('modifie un lien au nom de la session', async () => {
    const service = serviceMock();
    service.modifier.mockResolvedValue(LIEN);
    const controleur = new LiensController(
      service as unknown as LiensService,
    );

    const reponse = await controleur.modifier(
      ID,
      { url_originale: 'https://example.com/' },
      requeteAuthentifiee(),
    );

    expect(reponse.id).toBe(ID);
    expect(service.modifier).toHaveBeenCalledWith(
      ID,
      expect.objectContaining({ id: 1 }),
      { url_originale: 'https://example.com/' },
    );
  });

  it('supprime un lien au nom de la session', async () => {
    const service = serviceMock();
    service.supprimer.mockResolvedValue(undefined);
    const controleur = new LiensController(
      service as unknown as LiensService,
    );

    await controleur.supprimer(ID, requeteAuthentifiee());

    expect(service.supprimer).toHaveBeenCalledWith(
      ID,
      expect.objectContaining({ id: 1 }),
    );
  });
});
