import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { GenerateurJeton } from '../../src/auth/infrastructure/generateur-jeton.js';
import { TentativeConnexion } from '../../src/base-de-donnees/entites/tentative-connexion.entity.js';
import {
  MOT_DE_PASSE_FABRIQUE,
  creerUtilisateur,
} from './support/fabriques.js';
import {
  demarrerIntegration,
  nettoyerBase,
  type ContexteIntegration,
} from './support/contexte.js';

const MAUVAIS_MOT_DE_PASSE = 'un-mauvais-mot-de-passe-2026';

describe('B7 — limitation des essais de connexion', () => {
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

  it('bloque après cinq échecs et renvoie un 429 conforme à la RFC 9457', async () => {
    const email = 'limite@exemple.test';
    await creerUtilisateur(contexte.base.dataSource, { email });

    for (let essai = 0; essai < 5; essai += 1) {
      const reponse = await request(contexte.app.getHttpServer())
        .post('/sessions')
        .send({ email, mot_de_passe: MAUVAIS_MOT_DE_PASSE });

      expect(reponse.status).toBe(401);
    }

    const sixieme = await request(contexte.app.getHttpServer())
      .post('/sessions')
      .send({ email, mot_de_passe: MAUVAIS_MOT_DE_PASSE });

    expect(sixieme.status).toBe(429);
    expect(sixieme.headers['content-type']).toContain(
      'application/problem+json',
    );
    expect(sixieme.body).toMatchObject({
      type: 'https://exemple.test/problem/trop-de-tentatives',
      title: 'Trop de tentatives',
      status: 429,
      instance: '/sessions',
      retry_after_secondes: 900,
    });
    expect(typeof sixieme.body.detail).toBe('string');

    // Même le bon mot de passe attend la fin de la fenêtre.
    const bonMotDePasse = await request(contexte.app.getHttpServer())
      .post('/sessions')
      .send({ email, mot_de_passe: MOT_DE_PASSE_FABRIQUE });
    expect(bonMotDePasse.status).toBe(429);

    // Le sixième essai est refusé avant d'être enregistré : il reste 5 lignes.
    const tentatives = contexte.base.dataSource.getRepository(
      TentativeConnexion,
    );
    await expect(tentatives.count()).resolves.toBe(5);
  });

  it('ne compte que les échecs de la fenêtre de quinze minutes', async () => {
    const email = 'fenetre@exemple.test';
    await creerUtilisateur(contexte.base.dataSource, { email });

    const generateur = new GenerateurJeton();
    const cleEmail = generateur.empreinteEmail(email);

    // Un ancien échec, hors de la fenêtre, ne doit pas compter.
    await contexte.base.dataSource.query(
      `INSERT INTO tentative_connexion (cle_email, cree_le)
       VALUES ($1, now() - interval '20 minutes')`,
      [cleEmail],
    );

    const reponse = await request(contexte.app.getHttpServer())
      .post('/sessions')
      .send({ email, mot_de_passe: MAUVAIS_MOT_DE_PASSE });

    expect(reponse.status).toBe(401);

    const [total] = await contexte.base.dataSource.query<{ nombre: number }[]>(
      'SELECT count(*)::int AS nombre FROM tentative_connexion',
    );
    const [recent] = await contexte.base.dataSource.query<{ nombre: number }[]>(
      `SELECT count(*)::int AS nombre
         FROM tentative_connexion
        WHERE cree_le > now() - interval '15 minutes'`,
    );

    expect(total.nombre).toBe(2);
    expect(recent.nombre).toBe(1);
  });
});
