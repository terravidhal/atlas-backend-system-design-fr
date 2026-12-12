import { describe, expect, it, vi } from 'vitest';
import { ApplicationError } from '../common/application-error.js';
import type { LienAvecStats } from './domain/lien.js';
import type { LienRepository } from './domain/lien.repository.js';
import { LiensService } from './liens.service.js';

function lien(overrides: Partial<LienAvecStats> = {}): LienAvecStats {
  return {
    id: '0f8fad5b-d9cb-469f-a165-70867728950e',
    code: 'systeme1',
    urlOriginale: 'https://example.com/a',
    creeLe: new Date('2026-11-29T10:00:00.000Z'),
    expireLe: null,
    supprimeLe: null,
    totalClics: 0,
    premierClicLe: null,
    dernierClicLe: null,
    ...overrides,
  };
}

function creerDepot() {
  const depot = {
    creer: vi.fn(),
    trouverParCode: vi.fn(),
    trouverParId: vi.fn(),
    lister: vi.fn(),
    desactiver: vi.fn(),
    enregistrerClic: vi.fn(),
  };
  const service = new LiensService(depot as unknown as LienRepository);
  return { depot, service };
}

describe('LiensService', () => {
  it('crée un lien avec un alias et construit url_courte', async () => {
    const { depot, service } = creerDepot();
    depot.creer.mockResolvedValue(lien());

    const resultat = await service.creer({
      url_originale: 'https://example.com/a',
      code: 'systeme1',
    });

    expect(resultat.code).toBe('systeme1');
    expect(resultat.url_courte).toBe('https://sho.rt/systeme1');
    expect(resultat.statut).toBe('ACTIF');
    expect(depot.creer).toHaveBeenCalledWith({
      code: 'systeme1',
      urlOriginale: 'https://example.com/a',
      expireLe: null,
    });
  });

  it('réessaie avec un nouveau code quand un code généré est déjà pris', async () => {
    const { depot, service } = creerDepot();
    depot.creer
      .mockRejectedValueOnce({ code: '23505' })
      .mockResolvedValueOnce(lien({ code: 'abcdefgh' }));

    const resultat = await service.creer({
      url_originale: 'https://example.com/a',
    });

    expect(resultat.code).toBe('abcdefgh');
    expect(depot.creer).toHaveBeenCalledTimes(2);
  });

  it('refuse un alias déjà utilisé avec 409', async () => {
    const { depot, service } = creerDepot();
    depot.creer.mockRejectedValue({ code: '23505' });

    await expect(
      service.creer({
        url_originale: 'https://example.com/a',
        code: 'systeme1',
      }),
    ).rejects.toMatchObject({ status: 409, code: 'CODE_DEJA_UTILISE' });
  });

  it('refuse une URL invalide avant de toucher au dépôt', async () => {
    const { depot, service } = creerDepot();

    await expect(
      service.creer({ url_originale: 'javascript:alert(1)' }),
    ).rejects.toBeInstanceOf(ApplicationError);
    expect(depot.creer).not.toHaveBeenCalled();
  });

  it('redirige un lien actif et enregistre le clic', async () => {
    const { depot, service } = creerDepot();
    depot.trouverParCode.mockResolvedValue(lien());
    depot.enregistrerClic.mockResolvedValue(undefined);

    await expect(service.rediriger('systeme1')).resolves.toBe(
      'https://example.com/a',
    );
    expect(depot.enregistrerClic).toHaveBeenCalledWith(
      '0f8fad5b-d9cb-469f-a165-70867728950e',
    );
  });

  it('redirige quand même si le comptage du clic échoue', async () => {
    const { depot, service } = creerDepot();
    depot.trouverParCode.mockResolvedValue(lien());
    depot.enregistrerClic.mockRejectedValue(new Error('base indisponible'));

    await expect(service.rediriger('systeme1')).resolves.toBe(
      'https://example.com/a',
    );
  });

  it('renvoie 404 pour un code inconnu', async () => {
    const { depot, service } = creerDepot();
    depot.trouverParCode.mockResolvedValue(null);

    await expect(service.rediriger('inconnu1')).rejects.toMatchObject({
      status: 404,
      code: 'LIEN_INTROUVABLE',
    });
  });

  it('renvoie 410 pour un lien expiré ou supprimé', async () => {
    const { depot, service } = creerDepot();
    depot.trouverParCode.mockResolvedValue(
      lien({ expireLe: new Date('2020-01-01T00:00:00.000Z') }),
    );

    await expect(service.rediriger('systeme1')).rejects.toMatchObject({
      status: 410,
      code: 'LIEN_INDISPONIBLE',
    });
  });

  it('renvoie 404 quand le lien à lire ou désactiver est absent', async () => {
    const { depot, service } = creerDepot();
    depot.trouverParId.mockResolvedValue(null);
    depot.desactiver.mockResolvedValue(false);

    await expect(service.lire(lien().id)).rejects.toMatchObject({
      status: 404,
    });
    await expect(service.desactiver(lien().id)).rejects.toMatchObject({
      status: 404,
    });
  });
});
