import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configurerApplication } from '../src/config/application.js';
import {
  arreterBaseDeTest,
  demarrerBaseDeTest,
  type BaseDeTest,
} from './support/base-de-test.js';

const MOT_DE_PASSE = 'un-mot-de-passe-solide-2026';

// Une connexion réussie renvoie un en-tête `Set-Cookie`. On garde seulement
// la paire `session=...`, ce qu'un navigateur renverrait ensuite.
function valeurCookie(reponse: request.Response): string {
  const entete = reponse.headers['set-cookie'];
  const brut = Array.isArray(entete) ? entete[0] : entete;

  if (!brut) {
    throw new Error('La réponse ne contient pas de cookie de session.');
  }

  return brut.split(';')[0];
}

describe('B5 — authentification de zéro (e2e)', () => {
  let base: BaseDeTest;
  let app: INestApplication<App>;

  async function creerCompte(email: string): Promise<{ id: number }> {
    const reponse = await request(app.getHttpServer())
      .post('/utilisateurs')
      .send({
        email,
        nom: 'Camille',
        mot_de_passe: MOT_DE_PASSE,
      });

    expect(reponse.status).toBe(201);

    return reponse.body.donnees;
  }

  async function connecter(
    email: string,
    motDePasse = MOT_DE_PASSE,
  ): Promise<request.Response> {
    return request(app.getHttpServer())
      .post('/sessions')
      .send({ email, mot_de_passe: motDePasse });
  }

  beforeAll(async () => {
    base = await demarrerBaseDeTest();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configurerApplication(app);
    await app.init();
  }, 120000);

  afterAll(async () => {
    if (app) {
      await app.close();
    }
    if (base) {
      await arreterBaseDeTest(base);
    }
  }, 120000);

  it('parcourt le chemin complet : compte, connexion, session, déconnexion', async () => {
    const email = 'parcours@exemple.test';
    const utilisateur = await creerCompte(email);

    // Sans cookie, la route protégée refuse l'accès.
    let reponse = await request(app.getHttpServer()).get('/sessions/moi');
    expect(reponse.status).toBe(401);
    expect(reponse.body.title).toBe('Authentification requise');

    // Connexion : le jeton part dans un cookie HttpOnly.
    const connexion = await connecter(email);
    expect(connexion.status).toBe(201);
    expect(connexion.body.donnees).toMatchObject({
      utilisateur_id: utilisateur.id,
    });
    expect(connexion.body.donnees.expire_le).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
    );

    const setCookie = connexion.headers['set-cookie'];
    const brut = Array.isArray(setCookie) ? setCookie[0] : setCookie;
    expect(brut).toContain('session=');
    expect(brut).toContain('HttpOnly');
    expect(brut).toContain('SameSite=Lax');
    expect(brut).toContain('Path=/');

    const cookie = valeurCookie(connexion);

    // La session est valide et ne contient jamais le mot de passe.
    reponse = await request(app.getHttpServer())
      .get('/sessions/moi')
      .set('Cookie', cookie);
    expect(reponse.status).toBe(200);
    expect(reponse.body.donnees.utilisateur).toMatchObject({
      id: utilisateur.id,
      email,
      nom: 'Camille',
    });
    expect(JSON.stringify(reponse.body)).not.toContain('mot_de_passe');
    expect(JSON.stringify(reponse.body)).not.toContain('$argon2id$');

    // Déconnexion : la session est supprimée côté serveur.
    reponse = await request(app.getHttpServer())
      .delete('/sessions')
      .set('Cookie', cookie);
    expect(reponse.status).toBe(204);

    // Le même cookie ne fonctionne plus, même s'il a été copié.
    reponse = await request(app.getHttpServer())
      .get('/sessions/moi')
      .set('Cookie', cookie);
    expect(reponse.status).toBe(401);
  });

  it('ne dit jamais si l’email existe', async () => {
    const email = 'existe@exemple.test';
    await creerCompte(email);

    const mauvaisMotDePasse = await connecter(
      email,
      'un-mauvais-mot-de-passe-2026',
    );
    const emailInconnu = await connecter(
      'inconnu@exemple.test',
      'un-mauvais-mot-de-passe-2026',
    );

    expect(mauvaisMotDePasse.status).toBe(401);
    expect(emailInconnu.status).toBe(401);
    expect(mauvaisMotDePasse.body).toMatchObject({
      title: 'Identifiants invalides',
      status: 401,
    });
    expect(emailInconnu.body).toMatchObject({
      title: 'Identifiants invalides',
      status: 401,
    });
    expect(mauvaisMotDePasse.body.detail).toBe(emailInconnu.body.detail);
    expect(JSON.stringify(mauvaisMotDePasse.body)).not.toContain(email);
    expect(JSON.stringify(emailInconnu.body)).not.toContain(
      'inconnu@exemple.test',
    );
  });

  it('refuse une connexion sans corpo valide au format RFC 9457', async () => {
    const reponse = await request(app.getHttpServer())
      .post('/sessions')
      .send({ email: 'pas-un-email', mot_de_passe: MOT_DE_PASSE });

    expect(reponse.status).toBe(400);
    expect(reponse.headers['content-type']).toContain(
      'application/problem+json',
    );
    expect(reponse.body).toMatchObject({
      title: 'Requête invalide',
      status: 400,
      instance: '/sessions',
    });
    expect(reponse.body.erreurs).toContain("L'email n'est pas valide.");
  });

  it('refuse un compte suspendu avec le message générique', async () => {
    const email = 'suspendu@exemple.test';
    const utilisateur = await creerCompte(email);

    await base.dataSource.query(
      "UPDATE utilisateur SET statut = 'suspendu' WHERE id = $1",
      [String(utilisateur.id)],
    );

    const reponse = await connecter(email);

    expect(reponse.status).toBe(401);
    expect(reponse.body.title).toBe('Identifiants invalides');
  });

  it('limite les essais de connexion et renvoie 429', async () => {
    const email = 'limite@exemple.test';
    await creerCompte(email);

    for (let essai = 0; essai < 5; essai += 1) {
      const reponse = await connecter(email, 'un-mauvais-mot-de-passe-2026');
      expect(reponse.status).toBe(401);
    }

    const sixieme = await connecter(email, 'un-mauvais-mot-de-passe-2026');

    expect(sixieme.status).toBe(429);
    expect(sixieme.headers['content-type']).toContain(
      'application/problem+json',
    );
    expect(sixieme.body).toMatchObject({
      title: 'Trop de tentatives',
      status: 429,
      retry_after_secondes: 900,
    });

    // Même le bon mot de passe attend la fin de la fenêtre.
    const bonMotDePasse = await connecter(email);
    expect(bonMotDePasse.status).toBe(429);
  });

  it('refuse une session expirée et la supprime', async () => {
    const email = 'expiree@exemple.test';
    const utilisateur = await creerCompte(email);
    const connexion = await connecter(email);
    expect(connexion.status).toBe(201);
    const cookie = valeurCookie(connexion);

    await base.dataSource.query(
      `UPDATE session_utilisateur
         SET expire_le = now() - interval '1 minute'
       WHERE utilisateur_id = $1`,
      [String(utilisateur.id)],
    );

    const reponse = await request(app.getHttpServer())
      .get('/sessions/moi')
      .set('Cookie', cookie);

    expect(reponse.status).toBe(401);

    const [{ reste }] = await base.dataSource.query<{ reste: number }[]>(
      'SELECT count(*)::int AS reste FROM session_utilisateur WHERE utilisateur_id = $1',
      [String(utilisateur.id)],
    );
    expect(reste).toBe(0);
  });
});
