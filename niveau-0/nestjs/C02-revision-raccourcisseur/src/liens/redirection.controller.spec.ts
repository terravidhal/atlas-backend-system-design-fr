import type { Response } from 'express';
import { RedirectionController } from './redirection.controller.js';
import type { LiensService } from './liens.service.js';

describe('RedirectionController', () => {
  it('répond 302 sans cache vers l’URL d’origine', async () => {
    const service = {
      rediriger: vi.fn().mockResolvedValue('https://example.com/'),
    };
    const controleur = new RedirectionController(
      service as unknown as LiensService,
    );
    const setHeader = vi.fn();
    const status = vi.fn();
    const reponse = { setHeader, status } as unknown as Response;

    await controleur.rediriger('abcd1234', reponse);

    expect(service.rediriger).toHaveBeenCalledWith('abcd1234');
    expect(setHeader).toHaveBeenCalledWith('Cache-Control', 'no-store');
    expect(setHeader).toHaveBeenCalledWith(
      'Location',
      'https://example.com/',
    );
    expect(status).toHaveBeenCalledWith(302);
  });

  it('laisse remonter les erreurs du service', async () => {
    const erreur = new Error('lien absent');
    const service = { rediriger: vi.fn().mockRejectedValue(erreur) };
    const controleur = new RedirectionController(
      service as unknown as LiensService,
    );
    const setHeader = vi.fn();
    const status = vi.fn();
    const reponse = { setHeader, status } as unknown as Response;

    await expect(
      controleur.rediriger('abcd1234', reponse),
    ).rejects.toBe(erreur);
    expect(status).not.toHaveBeenCalled();
  });
});
