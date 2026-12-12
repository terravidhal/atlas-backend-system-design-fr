import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configurerApplication } from '../src/config/application.js';
import { seedDonneesDeDemonstration } from '../src/seed/donnees-demonstration.js';
import {
  arreterBaseDeTest,
  demarrerBaseDeTest,
  type BaseDeTest,
} from './support/base-de-test.js';

const MOT_DE_PASSE = 'demonstration-locale-2026';

function valeurCookie(reponse: request.Response): string {
  const entete = reponse.headers['set-cookie'];
  const brut = Array.isArray(entete) ? entete[0] : entete;

  if (!brut) {
    throw new Error('La réponse ne contient pas de cookie de session.');
  }

  return brut.split(';')[0];
}

// Ce test parle à un vrai PostgreSQL : il prouve les migrations, les
// contraintes, la redirection, le comptage, les droits et le format de réponse.
describe('C2 — raccourcisseur d’URL (e2e)', () => {
  let base: BaseDeTest;
  let app: INestApplication<App>;

  beforeAll(async () => {
    base = await demarrerBaseDeTest();
    await seedDonneesDeDemonstration(base.dataSource);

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

  async function connecter(email: string): Promise<string> {
    const reponse = await request(app.getHttpServer())
      .post('/sessions')
      .send({ email, mot_de_passe: MOT_DE_PASSE });

    expect(reponse.status).toBe(201);

    return valeurCookie(reponse);
  }

  it('a appliqué toutes les migrations', async () => {
    await expect(base.dataSource.showMigrations()).resolves.toBe(false);
  });

  it('GET /sante répond dans l’enveloppe commune', async () => {
    const reponse = await request(app.getHttpServer()).get('/sante');

    expect(reponse.status).toBe(200);
    expect(reponse.body.donnees).toEqual({ statut: 'ok' });
    expect(reponse.body.meta).toMatchObject({
      chemin: '/sante',
      methode: 'GET',
    });
  });

  it('GET /sante/pret confirme que PostgreSQL répond', async () => {
    const reponse = await request(app.getHttpServer()).get('/sante/pret');

    expect(reponse.status).toBe(200);
    expect(reponse.body.donnees).toEqual({ statut: 'ok', base: 'ok' });
  });

  it('GET /liens liste les liens actifs par défaut', async () => {
    const reponse = await request(app.getHttpServer()).get('/liens');

    expect(reponse.status).toBe(200);
    expect(reponse.body.donnees.pagination).toEqual({
      page: 1,
      taille: 10,
      total: 3,
      nombre_pages: 1,
    });

    const elements = reponse.body.donnees.elements;
    const codes = elements.map((lien: { code: string }) => lien.code);
    expect(codes).toEqual(
      expect.arrayContaining(['docs2026', 'guide2026', 'produit1']),
    );
    expect(codes).not.toContain('expire01');

    const docs = elements.find(
      (lien: { code: string }) => lien.code === 'docs2026',
    );
    expect(docs).toMatchObject({
      url_originale: 'https://docs.nestjs.com/',
      url_courte: 'https://sho.rt/docs2026',
      statut: 'ACTIF',
      proprietaire: { id: 1, nom: 'Camille' },
    });
    expect(docs.etiquettes).toEqual([
      { id: expect.any(Number), nom: 'documentation', slug: 'documentation' },
      { id: expect.any(Number), nom: 'equipe', slug: 'equipe' },
    ]);
  });

  it('GET /liens filtre par statut, recherche et étiquette', async () => {
    const expires = await request(app.getHttpServer()).get(
      '/liens?statut=expire',
    );
    expect(expires.status).toBe(200);
    expect(expires.body.donnees.elements).toHaveLength(1);
    expect(expires.body.donnees.elements[0].code).toBe('expire01');

    const recherches = await request(app.getHttpServer()).get(
      '/liens?q=DOCS',
    );
    expect(recherches.status).toBe(200);
    expect(recherches.body.donnees.elements).toHaveLength(1);
    expect(recherches.body.donnees.elements[0].code).toBe('docs2026');

    const etiquettes = await request(app.getHttpServer()).get(
      '/liens?etiquette=produit',
    );
    expect(etiquettes.status).toBe(200);
    expect(etiquettes.body.donnees.elements).toHaveLength(1);
    expect(etiquettes.body.donnees.elements[0].code).toBe('produit1');
  });

  it('GET /liens refuse une recherche trop courte', async () => {
    const reponse = await request(app.getHttpServer()).get('/liens?q=a');

    expect(reponse.status).toBe(400);
    expect(reponse.headers['content-type']).toContain(
      'application/problem+json',
    );
    expect(reponse.body.title).toBe('Requête invalide');
  });

  it('GET /liens/etiquettes renvoie les étiquettes', async () => {
    const reponse = await request(app.getHttpServer()).get(
      '/liens/etiquettes',
    );

    expect(reponse.status).toBe(200);
    expect(reponse.body.donnees.elements).toEqual([
      { id: expect.any(Number), nom: 'documentation', slug: 'documentation' },
      { id: expect.any(Number), nom: 'equipe', slug: 'equipe' },
      { id: expect.any(Number), nom: 'produit', slug: 'produit' },
    ]);
  });

  it('GET /liens/:id renvoie le lien et ses statistiques', async () => {
    const liste = await request(app.getHttpServer()).get('/liens');
    const docs = liste.body.donnees.elements.find(
      (lien: { code: string }) => lien.code === 'docs2026',
    );

    const reponse = await request(app.getHttpServer()).get(
      `/liens/${docs.id}`,
    );

    expect(reponse.status).toBe(200);
    expect(reponse.body.donnees).toMatchObject({
      id: docs.id,
      code: 'docs2026',
      total_clics: 3,
    });
    expect(reponse.body.donnees.premier_clic_le).toMatch(
      /^\d{4}-\d{2}-\d{2}T/,
    );
    expect(reponse.body.donnees.dernier_clic_le).toMatch(
      /^\d{4}-\d{2}-\d{2}T/,
    );
  });

  it('GET /{code} redirige en 302, sans cache, et compte le clic', async () => {
    const liste = await request(app.getHttpServer()).get('/liens');
    const docs = liste.body.donnees.elements.find(
      (lien: { code: string }) => lien.code === 'docs2026',
    );

    const redirection = await request(app.getHttpServer()).get(
      '/docs2026',
    );

    expect(redirection.status).toBe(302);
    expect(redirection.headers.location).toBe('https://docs.nestjs.com/');
    expect(redirection.headers['cache-control']).toBe('no-store');

    const lecture = await request(app.getHttpServer()).get(
      `/liens/${docs.id}`,
    );
    expect(lecture.body.donnees.total_clics).toBe(4);
  });

  it('GET /{code} renvoie 410 pour un lien expiré', async () => {
    const reponse = await request(app.getHttpServer()).get('/expire01');

    expect(reponse.status).toBe(410);
    expect(reponse.headers['content-type']).toContain(
      'application/problem+json',
    );
    expect(reponse.body).toMatchObject({
      title: 'Ressource disparue',
      status: 410,
    });
  });

  it('GET /{code} renvoie 404 pour un code inconnu ou réservé', async () => {
    for (const code of ['inconnu1', 'docs']) {
      const reponse = await request(app.getHttpServer()).get(`/${code}`);

      expect(reponse.status).toBe(404);
      expect(reponse.body.title).toBe('Ressource introuvable');
    }
  });

  it('POST /liens exige une session', async () => {
    const reponse = await request(app.getHttpServer())
      .post('/liens')
      .send({ url_originale: 'https://example.com/' });

    expect(reponse.status).toBe(401);
    expect(reponse.body.title).toBe('Authentification requise');
  });

  it('parcourt création, conflit, modification et suppression logique', async () => {
    const cookie = await connecter('camille@exemple.test');

    const creation = await request(app.getHttpServer())
      .post('/liens')
      .set('Cookie', cookie)
      .send({
        url_originale: 'https://example.com/nouveau',
        code: 'nouveau1',
        etiquettes: ['equipe'],
      });

    expect(creation.status).toBe(201);
    expect(creation.headers.location).toBe(
      `/liens/${creation.body.donnees.id}`,
    );
    expect(creation.body.donnees).toMatchObject({
      code: 'nouveau1',
      url_courte: 'https://sho.rt/nouveau1',
      statut: 'ACTIF',
      proprietaire_id: 1,
    });

    const conflit = await request(app.getHttpServer())
      .post('/liens')
      .set('Cookie', cookie)
      .send({
        url_originale: 'https://example.com/autre',
        code: 'nouveau1',
      });
    expect(conflit.status).toBe(409);
    expect(conflit.body.title).toBe('Code déjà utilisé');

    const modification = await request(app.getHttpServer())
      .patch(`/liens/${creation.body.donnees.id}`)
      .set('Cookie', cookie)
      .send({ url_originale: 'https://example.com/modifie' });

    expect(modification.status).toBe(200);
    expect(modification.body.donnees.url_originale).toBe(
      'https://example.com/modifie',
    );

    const suppression = await request(app.getHttpServer())
      .delete(`/liens/${creation.body.donnees.id}`)
      .set('Cookie', cookie);
    expect(suppression.status).toBe(204);

    const redirection = await request(app.getHttpServer()).get('/nouveau1');
    expect(redirection.status).toBe(410);

    const lecture = await request(app.getHttpServer()).get(
      `/liens/${creation.body.donnees.id}`,
    );
    expect(lecture.body.donnees.statut).toBe('SUPPRIME');
  });

  it('refuse une URL invalide au format RFC 9457', async () => {
    const cookie = await connecter('camille@exemple.test');

    const reponse = await request(app.getHttpServer())
      .post('/liens')
      .set('Cookie', cookie)
      .send({ url_originale: 'javascript:alert(1)' });

    expect(reponse.status).toBe(400);
    expect(reponse.headers['content-type']).toContain(
      'application/problem+json',
    );
    expect(reponse.body.title).toBe('Requête invalide');
  });

  it('GET /statistiques/liens renvoie les agrégats', async () => {
    const reponse = await request(app.getHttpServer()).get(
      '/statistiques/liens',
    );

    expect(reponse.status).toBe(200);
    // Le test de parcours a créé puis supprimé logiquement `nouveau1` : il
    // compte dans le total, pas dans les liens actifs.
    expect(reponse.body.donnees).toMatchObject({
      total_liens: 5,
      total_liens_actifs: 3,
      total_clics: 4,
      total_etiquettes: 3,
    });
    expect(reponse.body.donnees.par_etiquette).toEqual([
      { id: expect.any(Number), nom: 'documentation', slug: 'documentation', total_liens: 2 },
      { id: expect.any(Number), nom: 'equipe', slug: 'equipe', total_liens: 1 },
      { id: expect.any(Number), nom: 'produit', slug: 'produit', total_liens: 1 },
    ]);
    expect(reponse.body.donnees.clics_derniers_7_jours).toBe(4);
  });

  it('le seed est idempotent', async () => {
    const avant = await base.dataSource.query<{ total: number }[]>(
      'SELECT count(*)::int AS total FROM lien',
    );

    await seedDonneesDeDemonstration(base.dataSource);

    const apres = await base.dataSource.query<{ total: number }[]>(
      'SELECT count(*)::int AS total FROM lien',
    );

    expect(apres[0].total).toBe(avant[0].total);
  });

  it('les contraintes SQL refusent un code invalide et une URL non http', async () => {
    const [camille] = await base.dataSource.query<{ id: string }[]>(
      'SELECT id FROM utilisateur WHERE email = $1',
      ['camille@exemple.test'],
    );

    await expect(
      base.dataSource.query(
        `INSERT INTO lien (proprietaire_id, code, url_originale)
         VALUES ($1, $2, $3)`,
        [camille.id, 'Code1', 'https://example.com/'],
      ),
    ).rejects.toThrow(/lien_code_format/);

    await expect(
      base.dataSource.query(
        `INSERT INTO lien (proprietaire_id, code, url_originale)
         VALUES ($1, $2, $3)`,
        [camille.id, 'javascript1', 'javascript:alert(1)'],
      ),
    ).rejects.toThrow(/lien_url_scheme/);
  });
});
