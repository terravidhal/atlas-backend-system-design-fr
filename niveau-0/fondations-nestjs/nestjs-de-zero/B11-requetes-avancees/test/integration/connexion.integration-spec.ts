import { createHash } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { SessionUtilisateur } from '../../src/base-de-donnees/entites/session-utilisateur.entity.js';
import { TentativeConnexion } from '../../src/base-de-donnees/entites/tentative-connexion.entity.js';
import {
  MOT_DE_PASSE_FABRIQUE,
  creerUtilisateur,
} from './support/fabriques.js';
import { enteteSetCookie, valeurCookie } from './support/http.js';
import {
  demarrerIntegration,
  nettoyerBase,
  type ContexteIntegration,
} from './support/contexte.js';

const MAUVAIS_MOT_DE_PASSE = 'un-mauvais-mot-de-passe-2026';

describe('B7 — connexion, session et déconnexion', () => {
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

  it('parcourt inscription, connexion, session et déconnexion', async () => {
    const email = 'parcours@exemple.test';

    const inscription = await request(contexte.app.getHttpServer())
      .post('/utilisateurs')
      .send({
        email,
        nom: 'Camille',
        mot_de_passe: MOT_DE_PASSE_FABRIQUE,
      });

    expect(inscription.status).toBe(201);
    const utilisateurId = inscription.body.donnees.id as number;

    // Sans cookie, la route protégée refuse avant d'atteindre le contrôleur.
    let reponse = await request(contexte.app.getHttpServer()).get(
      '/sessions/moi',
    );
    expect(reponse.status).toBe(401);
    expect(reponse.headers['content-type']).toContain(
      'application/problem+json',
    );
    expect(reponse.body.title).toBe('Authentification requise');

    // Connexion : le jeton part dans un cookie, jamais dans le corps.
    const connexion = await request(contexte.app.getHttpServer())
      .post('/sessions')
      .send({ email, mot_de_passe: MOT_DE_PASSE_FABRIQUE });

    expect(connexion.status).toBe(201);
    expect(connexion.body.donnees.utilisateur_id).toBe(utilisateurId);
    expect(connexion.body.donnees.expire_le).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
    );

    const entete = enteteSetCookie(connexion);
    expect(entete).toContain('session=');
    expect(entete).toContain('HttpOnly');
    expect(entete).toContain('SameSite=Lax');
    expect(entete).toContain('Path=/');

    const cookie = valeurCookie(connexion);
    const jeton = cookie.slice('session='.length);
    expect(JSON.stringify(connexion.body)).not.toContain(jeton);

    // La base ne garde que l'empreinte SHA-256 du jeton.
    const sessions = contexte.base.dataSource.getRepository(SessionUtilisateur);
    const lignes = await sessions.findBy({
      utilisateurId: String(utilisateurId),
    });
    expect(lignes).toHaveLength(1);

    const empreinteAttendue = createHash('sha256')
      .update(jeton)
      .digest('hex');
    expect(lignes[0].jetonHash).toBe(empreinteAttendue);
    expect(lignes[0].jetonHash).not.toBe(jeton);
    expect(lignes[0].expireLe.getTime()).toBeGreaterThan(
      Date.now() + 7 * 60 * 60 * 1000,
    );
    expect(lignes[0].expireLe.getTime()).toBeLessThan(
      Date.now() + 8 * 60 * 60 * 1000 + 60 * 1000,
    );

    // La session courante recharge l'utilisateur sans son hash.
    reponse = await request(contexte.app.getHttpServer())
      .get('/sessions/moi')
      .set('Cookie', cookie);
    expect(reponse.status).toBe(200);
    expect(reponse.body.donnees.utilisateur).toMatchObject({
      id: utilisateurId,
      email,
      nom: 'Camille',
    });
    expect(JSON.stringify(reponse.body)).not.toContain('$argon2id$');
    expect(JSON.stringify(reponse.body)).not.toContain('motDePasseHash');

    // La déconnexion supprime la ligne en base.
    reponse = await request(contexte.app.getHttpServer())
      .delete('/sessions')
      .set('Cookie', cookie);
    expect(reponse.status).toBe(204);
    await expect(sessions.count()).resolves.toBe(0);

    // L'ancien cookie, même copié, ne vaut plus rien.
    reponse = await request(contexte.app.getHttpServer())
      .get('/sessions/moi')
      .set('Cookie', cookie);
    expect(reponse.status).toBe(401);
  });

  it('ne dit jamais si l’email existe et ne stocke pas l’email des échecs', async () => {
    const email = 'existe@exemple.test';
    await creerUtilisateur(contexte.base.dataSource, { email });

    const mauvaisMotDePasse = await request(contexte.app.getHttpServer())
      .post('/sessions')
      .send({ email, mot_de_passe: MAUVAIS_MOT_DE_PASSE });
    const emailInconnu = await request(contexte.app.getHttpServer())
      .post('/sessions')
      .send({
        email: 'inconnu@exemple.test',
        mot_de_passe: MAUVAIS_MOT_DE_PASSE,
      });

    expect(mauvaisMotDePasse.status).toBe(401);
    expect(emailInconnu.status).toBe(401);
    expect(mauvaisMotDePasse.headers['content-type']).toContain(
      'application/problem+json',
    );
    expect(emailInconnu.headers['content-type']).toContain(
      'application/problem+json',
    );
    expect(mauvaisMotDePasse.body).toMatchObject({
      title: 'Identifiants invalides',
      status: 401,
    });
    expect(emailInconnu.body.title).toBe(mauvaisMotDePasse.body.title);
    expect(emailInconnu.body.detail).toBe(mauvaisMotDePasse.body.detail);
    expect(JSON.stringify(mauvaisMotDePasse.body)).not.toContain(email);
    expect(JSON.stringify(emailInconnu.body)).not.toContain(
      'inconnu@exemple.test',
    );

    // Chaque échec est compté par une empreinte, jamais par l'email en clair.
    const tentatives = contexte.base.dataSource.getRepository(
      TentativeConnexion,
    );
    const lignes = await tentatives.find();
    expect(lignes).toHaveLength(2);

    for (const ligne of lignes) {
      expect(ligne.cleEmail).toMatch(/^[a-f0-9]{64}$/);
      expect(ligne.cleEmail).not.toContain(email);
    }
  });

  it('refuse un compte suspendu avec le message générique', async () => {
    await creerUtilisateur(contexte.base.dataSource, {
      email: 'suspendu@exemple.test',
      statut: 'suspendu',
    });

    const reponse = await request(contexte.app.getHttpServer())
      .post('/sessions')
      .send({
        email: 'suspendu@exemple.test',
        mot_de_passe: MOT_DE_PASSE_FABRIQUE,
      });

    expect(reponse.status).toBe(401);
    expect(reponse.body).toMatchObject({
      title: 'Identifiants invalides',
      status: 401,
      detail: 'Email ou mot de passe incorrect.',
    });
  });

  it('supprime une session expirée au passage', async () => {
    const utilisateur = await creerUtilisateur(contexte.base.dataSource, {
      email: 'expiree@exemple.test',
    });

    const connexion = await request(contexte.app.getHttpServer())
      .post('/sessions')
      .send({
        email: 'expiree@exemple.test',
        mot_de_passe: MOT_DE_PASSE_FABRIQUE,
      });
    expect(connexion.status).toBe(201);
    const cookie = valeurCookie(connexion);

    await contexte.base.dataSource.query(
      `UPDATE session_utilisateur
         SET expire_le = now() - interval '1 minute'
       WHERE utilisateur_id = $1`,
      [utilisateur.id],
    );

    const reponse = await request(contexte.app.getHttpServer())
      .get('/sessions/moi')
      .set('Cookie', cookie);

    expect(reponse.status).toBe(401);

    const sessions = contexte.base.dataSource.getRepository(SessionUtilisateur);
    await expect(
      sessions.countBy({ utilisateurId: utilisateur.id }),
    ).resolves.toBe(0);
  });

  it('efface les échecs après une connexion réussie', async () => {
    await creerUtilisateur(contexte.base.dataSource, {
      email: 'reussite@exemple.test',
    });

    const echec = await request(contexte.app.getHttpServer())
      .post('/sessions')
      .send({
        email: 'reussite@exemple.test',
        mot_de_passe: MAUVAIS_MOT_DE_PASSE,
      });
    expect(echec.status).toBe(401);

    const tentatives = contexte.base.dataSource.getRepository(
      TentativeConnexion,
    );
    await expect(tentatives.count()).resolves.toBe(1);

    const reussite = await request(contexte.app.getHttpServer())
      .post('/sessions')
      .send({
        email: 'reussite@exemple.test',
        mot_de_passe: MOT_DE_PASSE_FABRIQUE,
      });
    expect(reussite.status).toBe(201);

    await expect(tentatives.count()).resolves.toBe(0);
  });
});
