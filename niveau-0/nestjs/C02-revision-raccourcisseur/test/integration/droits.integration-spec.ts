import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  MOT_DE_PASSE_FABRIQUE,
  creerLien,
  creerUtilisateur,
} from './support/fabriques.js';
import { valeurCookie } from './support/http.js';
import {
  demarrerIntegration,
  nettoyerBase,
  type ContexteIntegration,
} from './support/contexte.js';

// Ce fichier prouve les deux niveaux de droits :
// - le rôle (utilisateur ou admin) grâce à `GardeRoles` ;
// - la propriété d'un lien grâce au service.
// Les refus doivent être des 403 RFC 9457, pas des 401 : la session est
// valide, c'est le droit qui manque.
describe('C2 — rôles, propriété et refus 403', () => {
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

  it('refuse une création sans session avec un 401', async () => {
    const reponse = await request(contexte.app.getHttpServer())
      .post('/liens')
      .send({ url_originale: 'https://example.com/' });

    expect(reponse.status).toBe(401);
    expect(reponse.headers['content-type']).toContain(
      'application/problem+json',
    );
    expect(reponse.body.title).toBe('Authentification requise');
  });

  it('crée un lien au nom de l’utilisateur connecté', async () => {
    const proprietaire = await creerUtilisateur(contexte.base.dataSource, {
      email: 'proprietaire@exemple.test',
      nom: 'Camille',
    });
    const cookie = await connecter(proprietaire.email);

    const reponse = await request(contexte.app.getHttpServer())
      .post('/liens')
      .set('Cookie', cookie)
      .send({
        url_originale: 'https://example.com/',
        code: 'monlien1',
      });

    expect(reponse.status).toBe(201);
    expect(reponse.body.donnees.proprietaire_id).toBe(
      Number(proprietaire.id),
    );
  });

  it('refuse avec 403 la modification par un autre utilisateur', async () => {
    const proprietaire = await creerUtilisateur(contexte.base.dataSource, {
      email: 'proprietaire@exemple.test',
    });
    const intrus = await creerUtilisateur(contexte.base.dataSource, {
      email: 'intrus@exemple.test',
    });
    const lien = await creerLien(contexte.base.dataSource, {
      proprietaireId: proprietaire.id,
      code: 'monlien1',
    });
    const cookie = await connecter(intrus.email);

    const reponse = await request(contexte.app.getHttpServer())
      .patch(`/liens/${lien.id}`)
      .set('Cookie', cookie)
      .send({ url_originale: 'https://example.com/vole' });

    expect(reponse.status).toBe(403);
    expect(reponse.headers['content-type']).toContain(
      'application/problem+json',
    );
    expect(reponse.body).toMatchObject({
      type: 'https://exemple.test/problem/acces-refuse',
      title: 'Accès refusé',
      status: 403,
      instance: `/liens/${lien.id}`,
    });
  });

  it('laisse le propriétaire modifier son lien', async () => {
    const proprietaire = await creerUtilisateur(contexte.base.dataSource, {
      email: 'proprietaire@exemple.test',
    });
    const lien = await creerLien(contexte.base.dataSource, {
      proprietaireId: proprietaire.id,
      code: 'monlien1',
    });
    const cookie = await connecter(proprietaire.email);

    const reponse = await request(contexte.app.getHttpServer())
      .patch(`/liens/${lien.id}`)
      .set('Cookie', cookie)
      .send({ url_originale: 'https://example.com/modifie' });

    expect(reponse.status).toBe(200);
    expect(reponse.body.donnees.url_originale).toBe(
      'https://example.com/modifie',
    );
  });

  it('laisse un administrateur modifier le lien d’un autre', async () => {
    const proprietaire = await creerUtilisateur(contexte.base.dataSource, {
      email: 'proprietaire@exemple.test',
    });
    const admin = await creerUtilisateur(contexte.base.dataSource, {
      email: 'admin@exemple.test',
      role: 'admin',
    });
    const lien = await creerLien(contexte.base.dataSource, {
      proprietaireId: proprietaire.id,
      code: 'monlien1',
    });
    const cookie = await connecter(admin.email);

    const reponse = await request(contexte.app.getHttpServer())
      .patch(`/liens/${lien.id}`)
      .set('Cookie', cookie)
      .send({ url_originale: 'https://example.com/admin' });

    expect(reponse.status).toBe(200);
    expect(reponse.body.donnees.url_originale).toBe(
      'https://example.com/admin',
    );
  });

  it('refuse la suppression par un autre puis l’autorise au propriétaire', async () => {
    const proprietaire = await creerUtilisateur(contexte.base.dataSource, {
      email: 'proprietaire@exemple.test',
    });
    const intrus = await creerUtilisateur(contexte.base.dataSource, {
      email: 'intrus@exemple.test',
    });
    const lien = await creerLien(contexte.base.dataSource, {
      proprietaireId: proprietaire.id,
      code: 'monlien1',
    });

    const refus = await request(contexte.app.getHttpServer())
      .delete(`/liens/${lien.id}`)
      .set('Cookie', await connecter(intrus.email));

    expect(refus.status).toBe(403);

    const succes = await request(contexte.app.getHttpServer())
      .delete(`/liens/${lien.id}`)
      .set('Cookie', await connecter(proprietaire.email));

    expect(succes.status).toBe(204);

    const redirection = await request(contexte.app.getHttpServer()).get(
      '/monlien1',
    );
    expect(redirection.status).toBe(410);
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
});
