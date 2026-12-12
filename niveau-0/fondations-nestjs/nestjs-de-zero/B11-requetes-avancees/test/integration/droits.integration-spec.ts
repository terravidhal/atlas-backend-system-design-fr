import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Materiel } from '../../src/base-de-donnees/entites/materiel.entity.js';
import {
  MOT_DE_PASSE_FABRIQUE,
  creerMateriel,
  creerUtilisateur,
} from './support/fabriques.js';
import { valeurCookie } from './support/http.js';
import {
  demarrerIntegration,
  nettoyerBase,
  type ContexteIntegration,
} from './support/contexte.js';

// Ce fichier prouve les deux niveaux de droits de B10 contre un vrai
// PostgreSQL :
// - le rôle (utilisateur ou admin) grâce à `GardeRoles` ;
// - la propriété d'une ressource grâce au service du catalogue.
// Les refus doivent être des 403 RFC 9457, pas des 401 : la session est
// valide, c'est le droit qui manque.
describe('B10 — rôles, propriété et refus 403', () => {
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

  async function connecter(email: string): Promise<string> {
    const reponse = await request(contexte.app.getHttpServer())
      .post('/sessions')
      .send({ email, mot_de_passe: MOT_DE_PASSE_FABRIQUE });

    expect(reponse.status).toBe(201);

    return valeurCookie(reponse);
  }

  it('refuse une publication sans session avec un 401', async () => {
    const reponse = await request(contexte.app.getHttpServer())
      .post('/materiels')
      .send({ nom: 'Scie', etat: 'bon' });

    expect(reponse.status).toBe(401);
    expect(reponse.headers['content-type']).toContain(
      'application/problem+json',
    );
    expect(reponse.body.title).toBe('Authentification requise');
  });

  it('publie un matériel au nom de l’utilisateur connecté', async () => {
    const proprietaire = await creerUtilisateur(contexte.base.dataSource, {
      email: 'proprietaire@exemple.test',
      nom: 'Camille',
    });
    const cookie = await connecter(proprietaire.email);

    const reponse = await request(contexte.app.getHttpServer())
      .post('/materiels')
      .set('Cookie', cookie)
      .send({
        nom: '  Scie circulaire  ',
        etat: 'bon',
        description: '  Avec sa lame.  ',
      });

    expect(reponse.status).toBe(201);
    expect(reponse.body.donnees).toMatchObject({
      proprietaire_id: Number(proprietaire.id),
      nom: 'Scie circulaire',
      etat: 'bon',
      description: 'Avec sa lame.',
    });

    const depot = contexte.base.dataSource.getRepository(Materiel);
    const ligne = await depot.findOneByOrFail({ nom: 'Scie circulaire' });
    expect(ligne.proprietaireId).toBe(proprietaire.id);
  });

  it('refuse avec 403 la modification par un autre utilisateur', async () => {
    const proprietaire = await creerUtilisateur(contexte.base.dataSource, {
      email: 'proprietaire@exemple.test',
    });
    const intrus = await creerUtilisateur(contexte.base.dataSource, {
      email: 'intrus@exemple.test',
    });
    const materiel = await creerMateriel(contexte.base.dataSource, {
      proprietaireId: proprietaire.id,
      nom: 'Perceuse',
    });
    const cookie = await connecter(intrus.email);

    const reponse = await request(contexte.app.getHttpServer())
      .patch(`/materiels/${materiel.id}`)
      .set('Cookie', cookie)
      .send({ nom: 'Perceuse volée' });

    expect(reponse.status).toBe(403);
    expect(reponse.headers['content-type']).toContain(
      'application/problem+json',
    );
    expect(reponse.body).toMatchObject({
      type: 'https://exemple.test/problem/acces-refuse',
      title: 'Accès refusé',
      status: 403,
      instance: `/materiels/${materiel.id}`,
    });

    const depot = contexte.base.dataSource.getRepository(Materiel);
    const ligne = await depot.findOneByOrFail({ id: materiel.id });
    expect(ligne.nom).toBe('Perceuse');
  });

  it('laisse le propriétaire modifier son matériel', async () => {
    const proprietaire = await creerUtilisateur(contexte.base.dataSource, {
      email: 'proprietaire@exemple.test',
    });
    const materiel = await creerMateriel(contexte.base.dataSource, {
      proprietaireId: proprietaire.id,
      nom: 'Perceuse',
    });
    const cookie = await connecter(proprietaire.email);

    const reponse = await request(contexte.app.getHttpServer())
      .patch(`/materiels/${materiel.id}`)
      .set('Cookie', cookie)
      .send({ nom: 'Perceuse sans fil', etat: 'neuf' });

    expect(reponse.status).toBe(200);
    expect(reponse.body.donnees).toMatchObject({
      id: Number(materiel.id),
      nom: 'Perceuse sans fil',
      etat: 'neuf',
    });
  });

  it('laisse un administrateur modifier le matériel d’un autre', async () => {
    const proprietaire = await creerUtilisateur(contexte.base.dataSource, {
      email: 'proprietaire@exemple.test',
    });
    const admin = await creerUtilisateur(contexte.base.dataSource, {
      email: 'admin@exemple.test',
      role: 'admin',
    });
    const materiel = await creerMateriel(contexte.base.dataSource, {
      proprietaireId: proprietaire.id,
      nom: 'Perceuse',
    });
    const cookie = await connecter(admin.email);

    const reponse = await request(contexte.app.getHttpServer())
      .patch(`/materiels/${materiel.id}`)
      .set('Cookie', cookie)
      .send({ etat: 'use' });

    expect(reponse.status).toBe(200);
    expect(reponse.body.donnees.etat).toBe('use');
  });

  it('refuse la suppression par un autre utilisateur puis l’autorise au propriétaire', async () => {
    const proprietaire = await creerUtilisateur(contexte.base.dataSource, {
      email: 'proprietaire@exemple.test',
    });
    const intrus = await creerUtilisateur(contexte.base.dataSource, {
      email: 'intrus@exemple.test',
    });
    const materiel = await creerMateriel(contexte.base.dataSource, {
      proprietaireId: proprietaire.id,
      nom: 'Perceuse',
    });

    const refus = await request(contexte.app.getHttpServer())
      .delete(`/materiels/${materiel.id}`)
      .set('Cookie', await connecter(intrus.email));

    expect(refus.status).toBe(403);
    expect(refus.body.title).toBe('Accès refusé');

    const succes = await request(contexte.app.getHttpServer())
      .delete(`/materiels/${materiel.id}`)
      .set('Cookie', await connecter(proprietaire.email));

    expect(succes.status).toBe(204);

    // Le retrait est logique : la fiche quitte le catalogue public.
    const lecture = await request(contexte.app.getHttpServer()).get(
      `/materiels/${materiel.id}`,
    );
    expect(lecture.status).toBe(404);
  });

  it('laisse un administrateur retirer le matériel d’un autre', async () => {
    const proprietaire = await creerUtilisateur(contexte.base.dataSource, {
      email: 'proprietaire@exemple.test',
    });
    const admin = await creerUtilisateur(contexte.base.dataSource, {
      email: 'admin@exemple.test',
      role: 'admin',
    });
    const materiel = await creerMateriel(contexte.base.dataSource, {
      proprietaireId: proprietaire.id,
      nom: 'Perceuse',
    });

    const reponse = await request(contexte.app.getHttpServer())
      .delete(`/materiels/${materiel.id}`)
      .set('Cookie', await connecter(admin.email));

    expect(reponse.status).toBe(204);
  });

  it('réserve la liste des comptes aux administrateurs', async () => {
    const utilisateur = await creerUtilisateur(contexte.base.dataSource, {
      email: 'utilisateur@exemple.test',
    });
    const cookie = await connecter(utilisateur.email);

    const reponse = await request(contexte.app.getHttpServer())
      .get('/utilisateurs')
      .set('Cookie', cookie);

    expect(reponse.status).toBe(403);
    expect(reponse.headers['content-type']).toContain(
      'application/problem+json',
    );
    expect(reponse.body).toMatchObject({
      type: 'https://exemple.test/problem/acces-refuse',
      title: 'Accès refusé',
      status: 403,
      instance: '/utilisateurs',
    });
    expect(JSON.stringify(reponse.body)).not.toContain('$argon2id$');
  });

  it('liste les comptes pour un administrateur, sans hash', async () => {
    const admin = await creerUtilisateur(contexte.base.dataSource, {
      email: 'admin@exemple.test',
      nom: 'Morgan',
      role: 'admin',
    });
    await creerUtilisateur(contexte.base.dataSource, {
      email: 'camille@exemple.test',
      nom: 'Camille',
    });
    const cookie = await connecter(admin.email);

    const reponse = await request(contexte.app.getHttpServer())
      .get('/utilisateurs')
      .set('Cookie', cookie);

    expect(reponse.status).toBe(200);
    expect(reponse.body.donnees.pagination).toEqual({
      page: 1,
      taille: 10,
      total: 2,
      nombre_pages: 1,
    });
    expect(reponse.body.donnees.elements).toHaveLength(2);
    expect(JSON.stringify(reponse.body)).not.toContain('$argon2id$');
    expect(JSON.stringify(reponse.body)).not.toContain('motDePasseHash');
  });

  it('refuse la liste des comptes sans session avec un 401', async () => {
    const reponse = await request(contexte.app.getHttpServer()).get(
      '/utilisateurs',
    );

    expect(reponse.status).toBe(401);
    expect(reponse.body.title).toBe('Authentification requise');
  });

  it('refuse une modification vide avec un 400 après contrôle des droits', async () => {
    const proprietaire = await creerUtilisateur(contexte.base.dataSource, {
      email: 'proprietaire@exemple.test',
    });
    const materiel = await creerMateriel(contexte.base.dataSource, {
      proprietaireId: proprietaire.id,
      nom: 'Perceuse',
    });
    const cookie = await connecter(proprietaire.email);

    const reponse = await request(contexte.app.getHttpServer())
      .patch(`/materiels/${materiel.id}`)
      .set('Cookie', cookie)
      .send({});

    expect(reponse.status).toBe(400);
    expect(reponse.body).toMatchObject({
      type: 'https://exemple.test/problem/modification-vide',
      title: 'Requête invalide',
      status: 400,
    });
  });
});
