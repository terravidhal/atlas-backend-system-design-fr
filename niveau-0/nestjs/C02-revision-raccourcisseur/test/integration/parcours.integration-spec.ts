import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { valeurCookie } from './support/http.js';
import {
  demarrerIntegration,
  nettoyerBase,
  type ContexteIntegration,
} from './support/contexte.js';

const MOT_DE_PASSE = 'un-mot-de-passe-solide-2026';

describe('C2 — parcours complet inscription, lien, redirection', () => {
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

  async function creerCompte(email: string): Promise<number> {
    const reponse = await request(contexte.app.getHttpServer())
      .post('/utilisateurs')
      .send({ email, nom: 'Camille', mot_de_passe: MOT_DE_PASSE });

    expect(reponse.status).toBe(201);

    return reponse.body.donnees.id as number;
  }

  async function connecter(email: string): Promise<string> {
    const reponse = await request(contexte.app.getHttpServer())
      .post('/sessions')
      .send({ email, mot_de_passe: MOT_DE_PASSE });

    expect(reponse.status).toBe(201);

    return valeurCookie(reponse);
  }

  it('crée un lien, redirige et renvoie les statistiques', async () => {
    await creerCompte('camille@exemple.test');
    const cookie = await connecter('camille@exemple.test');

    const creation = await request(contexte.app.getHttpServer())
      .post('/liens')
      .set('Cookie', cookie)
      .send({
        url_originale: 'https://example.com/article',
        code: 'perso0001',
        etiquettes: ['equipe'],
      });

    expect(creation.status).toBe(201);
    expect(creation.body.donnees).toMatchObject({
      code: 'perso0001',
      url_courte: 'https://sho.rt/perso0001',
      statut: 'ACTIF',
      etiquettes: [
        { id: expect.any(Number), nom: 'equipe', slug: 'equipe' },
      ],
    });

    const redirection = await request(contexte.app.getHttpServer()).get(
      '/perso0001',
    );
    expect(redirection.status).toBe(302);
    expect(redirection.headers.location).toBe(
      'https://example.com/article',
    );

    const lecture = await request(contexte.app.getHttpServer()).get(
      `/liens/${creation.body.donnees.id}`,
    );
    expect(lecture.status).toBe(200);
    expect(lecture.body.donnees.total_clics).toBe(1);
    expect(lecture.body.donnees.premier_clic_le).toMatch(
      /^\d{4}-\d{2}-\d{2}T/,
    );
  });

  it('génère un code unique quand aucun alias n’est fourni', async () => {
    await creerCompte('camille@exemple.test');
    const cookie = await connecter('camille@exemple.test');

    const reponse = await request(contexte.app.getHttpServer())
      .post('/liens')
      .set('Cookie', cookie)
      .send({ url_originale: 'https://example.com/' });

    expect(reponse.status).toBe(201);
    expect(reponse.body.donnees.code).toMatch(/^[0-9a-z]{8}$/);
  });

  it('refuse une URL invalide et une date passée', async () => {
    await creerCompte('camille@exemple.test');
    const cookie = await connecter('camille@exemple.test');

    for (const corps of [
      { url_originale: 'javascript:alert(1)' },
      {
        url_originale: 'https://example.com/',
        expire_le: '2020-01-01T00:00:00Z',
      },
    ]) {
      const reponse = await request(contexte.app.getHttpServer())
        .post('/liens')
        .set('Cookie', cookie)
        .send(corps);

      expect(reponse.status).toBe(400);
      expect(reponse.headers['content-type']).toContain(
        'application/problem+json',
      );
    }
  });

  it('limite les essais de connexion et renvoie 429', async () => {
    await creerCompte('limite@exemple.test');

    for (let essai = 0; essai < 5; essai += 1) {
      const reponse = await request(contexte.app.getHttpServer())
        .post('/sessions')
        .send({
          email: 'limite@exemple.test',
          mot_de_passe: 'un-mauvais-mot-de-passe-2026',
        });

      expect(reponse.status).toBe(401);
    }

    const sixieme = await request(contexte.app.getHttpServer())
      .post('/sessions')
      .send({
        email: 'limite@exemple.test',
        mot_de_passe: MOT_DE_PASSE,
      });

    expect(sixieme.status).toBe(429);
    expect(sixieme.body).toMatchObject({
      title: 'Trop de tentatives',
      status: 429,
      retry_after_secondes: 900,
    });
  });
});
