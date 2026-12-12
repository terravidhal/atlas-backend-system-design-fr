import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  MOT_DE_PASSE_FABRIQUE,
  creerUtilisateur,
} from './support/fabriques.js';
import {
  demarrerIntegration,
  nettoyerBase,
  type ContexteIntegration,
} from './support/contexte.js';

// Vérifie que toutes les erreurs sortent avec la même forme RFC 9457.
function attendreProbleme(
  reponse: request.Response,
  statut: number,
): void {
  expect(reponse.status).toBe(statut);
  expect(reponse.headers['content-type']).toContain(
    'application/problem+json',
  );
  expect(reponse.body).toMatchObject({
    type: expect.any(String),
    title: expect.any(String),
    status: statut,
    detail: expect.any(String),
    instance: expect.any(String),
  });
}

describe('B7 — erreurs RFC 9457 sur une vraie base', () => {
  let contexte: ContexteIntegration;

  beforeAll(async () => {
    contexte = await demarrerIntegration();
  }, 120000);

  beforeEach(async () => {
    await nettoyerBase(contexte.base);
  });

  afterAll(async () => {
    if (contexte) {
      await contexte.fermer();
    }
  }, 120000);

  it('rend une validation invalide en 400 avec la liste des erreurs', async () => {
    const reponse = await request(contexte.app.getHttpServer()).get(
      '/materiels?page=0',
    );

    attendreProbleme(reponse, 400);
    expect(reponse.body).toMatchObject({
      type: 'about:blank',
      title: 'Requête invalide',
      detail: 'Le corps de la requête est invalide.',
      instance: '/materiels?page=0',
    });
    expect(reponse.body.erreurs).toContain(
      'Le numéro de page doit être au moins 1.',
    );
  });

  it('rend une route protégée sans session en 401', async () => {
    const reponse = await request(contexte.app.getHttpServer()).get(
      '/sessions/moi',
    );

    attendreProbleme(reponse, 401);
    expect(reponse.body).toMatchObject({
      title: 'Authentification requise',
      detail: 'Session absente ou expirée.',
      instance: '/sessions/moi',
    });
  });

  it('rend une ressource absente en 404', async () => {
    const reponse = await request(contexte.app.getHttpServer()).get(
      '/materiels/999999',
    );

    attendreProbleme(reponse, 404);
    expect(reponse.body.title).toBe('Ressource introuvable');
    expect(reponse.body.instance).toBe('/materiels/999999');
  });

  it('rend une route inconnue en 404, sans fuite technique', async () => {
    const reponse = await request(contexte.app.getHttpServer()).get(
      '/route-qui-nexiste-pas',
    );

    attendreProbleme(reponse, 404);
    expect(reponse.body.title).toBe('Ressource introuvable');
    expect(reponse.body.instance).toBe('/route-qui-nexiste-pas');
    expect(JSON.stringify(reponse.body)).not.toContain('stack');
  });

  it('rend un email déjà utilisé en 409 avec un type dédié', async () => {
    await creerUtilisateur(contexte.base.dataSource, {
      email: 'conflit@exemple.test',
    });

    const reponse = await request(contexte.app.getHttpServer())
      .post('/utilisateurs')
      .send({
        email: 'conflit@exemple.test',
        nom: 'Autre personne',
        mot_de_passe: MOT_DE_PASSE_FABRIQUE,
      });

    attendreProbleme(reponse, 409);
    expect(reponse.body).toMatchObject({
      type: 'https://exemple.test/problem/email-deja-utilise',
      title: 'Email déjà utilisé',
      detail: 'Un compte existe déjà avec cet email.',
      instance: '/utilisateurs',
    });
  });
});
