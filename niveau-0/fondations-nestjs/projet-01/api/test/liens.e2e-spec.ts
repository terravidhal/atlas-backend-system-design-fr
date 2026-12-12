import type { INestApplication } from '@nestjs/common';
import type { PGlite } from '@electric-sql/pglite';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { creerApplicationTest } from './support/application-test.js';

function attendreProbleme(reponse: request.Response): void {
  expect(reponse.headers['content-type']).toContain(
    'application/problem+json',
  );
  expect(reponse.body).toHaveProperty('type');
  expect(reponse.body).toHaveProperty('title');
  expect(reponse.body).toHaveProperty('status');
  expect(reponse.body).toHaveProperty('code');
}

describe('API raccourcisseur d’URL (e2e)', () => {
  let app: INestApplication;
  let db: PGlite;

  beforeEach(async () => {
    ({ app, db } = await creerApplicationTest());
  });

  afterEach(async () => {
    await app.close();
  });

  function poster(corps: Record<string, unknown>) {
    return request(app.getHttpServer()).post('/liens').send(corps);
  }

  it('POST /liens crée un lien avec un code généré', async () => {
    const reponse = await poster({
      url_originale: 'https://example.com/articles/design',
    }).expect(201);

    expect(reponse.headers['content-type']).toContain('application/json');
    expect(reponse.headers.location).toMatch(/\/liens\/[0-9a-f-]{36}$/);
    expect(reponse.body).toMatchObject({
      url_originale: 'https://example.com/articles/design',
      statut: 'ACTIF',
      total_clics: 0,
      expire_le: null,
      supprime_le: null,
      premier_clic_le: null,
      dernier_clic_le: null,
    });
    expect(reponse.body.code).toMatch(/^[0-9a-z]{8}$/);
    expect(reponse.body.url_courte).toBe(
      `https://sho.rt/${reponse.body.code}`,
    );
    expect(reponse.body.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
  });

  it('POST /liens accepte un alias personnalisé et une expiration future', async () => {
    const reponse = await poster({
      url_originale: 'https://example.com/a',
      code: 'systeme1',
      expire_le: '2030-01-01T00:00:00.000Z',
    }).expect(201);

    expect(reponse.body.code).toBe('systeme1');
    expect(reponse.body.expire_le).toBe('2030-01-01T00:00:00.000Z');
    expect(reponse.body.url_courte).toBe('https://sho.rt/systeme1');
  });

  it('POST /liens refuse un code déjà utilisé avec 409', async () => {
    await poster({
      url_originale: 'https://example.com/a',
      code: 'systeme1',
    }).expect(201);

    const reponse = await poster({
      url_originale: 'https://example.com/b',
      code: 'systeme1',
    }).expect(409);

    attendreProbleme(reponse);
    expect(reponse.body.code).toBe('CODE_DEJA_UTILISE');
  });

  it('POST /liens refuse un code réservé ou mal formé avec 400', async () => {
    const reserve = await poster({
      url_originale: 'https://example.com/a',
      code: 'docs',
    }).expect(400);
    attendreProbleme(reserve);
    expect(reserve.body.code).toBe('CODE_RESERVE');

    const malForme = await poster({
      url_originale: 'https://example.com/a',
      code: 'ABC',
    }).expect(400);
    attendreProbleme(malForme);
    expect(malForme.body.code).toBe('CODE_INVALIDE');
  });

  it('POST /liens refuse les URL invalides, les identifiants et le passé', async () => {
    const schema = await poster({
      url_originale: 'javascript:alert(1)',
    }).expect(400);
    attendreProbleme(schema);
    expect(schema.body.code).toBe('URL_INVALIDE');

    const identifiants = await poster({
      url_originale: 'https://user:pass@hote.test/a',
    }).expect(400);
    expect(identifiants.body.code).toBe('URL_INVALIDE');

    const passe = await poster({
      url_originale: 'https://example.com/a',
      expire_le: '2020-01-01T00:00:00.000Z',
    }).expect(400);
    expect(passe.body.code).toBe('DATE_EXPIRATION_INVALIDE');
  });

  it('POST /liens valide le DTO et refuse les champs inconnus', async () => {
    const manquant = await poster({}).expect(400);
    attendreProbleme(manquant);
    expect(manquant.body.code).toBe('VALIDATION');
    expect(manquant.body.errors[0].pointer).toBe('#/url_originale');

    const inconnu = await poster({
      url_originale: 'https://example.com/a',
      surprise: true,
    }).expect(400);
    expect(inconnu.body.code).toBe('VALIDATION');
    expect(
      inconnu.body.errors.some(
        (erreur: { pointer: string }) => erreur.pointer === '#/surprise',
      ),
    ).toBe(true);
  });

  it('POST /liens renvoie 413 au-delà de 8 Ko', async () => {
    const reponse = await poster({
      url_originale: `https://example.com/${'a'.repeat(9_000)}`,
    }).expect(413);

    attendreProbleme(reponse);
    expect(reponse.body.code).toBe('CORPS_TROP_VOLUMINEUX');
  });

  it('POST /liens renvoie 400 pour un JSON mal formé', async () => {
    const reponse = await request(app.getHttpServer())
      .post('/liens')
      .set('Content-Type', 'application/json')
      .send('{"url_originale":')
      .expect(400);

    attendreProbleme(reponse);
    expect(reponse.body.code).toBe('JSON_INVALIDE');
  });

  it('GET /liens pagine, trie et filtre', async () => {
    await poster({
      url_originale: 'https://example.com/a',
      code: 'aaaa1',
    }).expect(201);
    await poster({
      url_originale: 'https://example.com/b',
      code: 'bbbb2',
    }).expect(201);

    await db.query(
      "UPDATE liens SET cree_le = '2026-01-01T00:00:00Z' WHERE code = 'aaaa1'",
    );
    await db.query(
      "UPDATE liens SET cree_le = '2026-02-01T00:00:00Z' WHERE code = 'bbbb2'",
    );

    const page = await request(app.getHttpServer())
      .get('/liens?page=1&limit=1&sort=cree_le')
      .expect(200);
    expect(page.body.page).toBe(1);
    expect(page.body.limit).toBe(1);
    expect(page.body.total).toBe(2);
    expect(page.body.items).toHaveLength(1);
    expect(page.body.items[0].code).toBe('aaaa1');

    const filtre = await request(app.getHttpServer())
      .get('/liens?code=bbbb2')
      .expect(200);
    expect(filtre.body.total).toBe(1);
    expect(filtre.body.items[0].code).toBe('bbbb2');

    const invalide = await request(app.getHttpServer())
      .get('/liens?limit=0')
      .expect(400);
    attendreProbleme(invalide);
    expect(invalide.body.errors[0].pointer).toBe('#/limit');
  });

  it('GET /liens/{id} renvoie les statistiques après des clics', async () => {
    const creation = await poster({
      url_originale: 'https://example.com/cible',
      code: 'stat001',
    }).expect(201);

    for (let index = 0; index < 2; index += 1) {
      await request(app.getHttpServer())
        .get('/stat001')
        .expect(302)
        .expect('Location', 'https://example.com/cible')
        .expect('Cache-Control', 'no-store');
    }

    const reponse = await request(app.getHttpServer())
      .get(`/liens/${creation.body.id}`)
      .expect(200);

    expect(reponse.body.total_clics).toBe(2);
    expect(reponse.body.premier_clic_le).toBeTypeOf('string');
    expect(reponse.body.dernier_clic_le).toBeTypeOf('string');
  });

  it('GET /liens/{id} renvoie 404 pour un UUID inconnu et 400 pour un UUID invalide', async () => {
    const inconnu = await request(app.getHttpServer())
      .get('/liens/0f8fad5b-d9cb-469f-a165-70867728950e')
      .expect(404);
    attendreProbleme(inconnu);
    expect(inconnu.body.code).toBe('LIEN_INTROUVABLE');

    const invalide = await request(app.getHttpServer())
      .get('/liens/pas-un-uuid')
      .expect(400);
    attendreProbleme(invalide);
    expect(invalide.body.code).toBe('REQUETE_INVALIDE');
  });

  it('DELETE /liens/{id} désactive sans effacer et renvoie 204', async () => {
    const creation = await poster({
      url_originale: 'https://example.com/a',
      code: 'suppr01',
    }).expect(201);

    await request(app.getHttpServer())
      .delete(`/liens/${creation.body.id}`)
      .expect(204);

    const apres = await request(app.getHttpServer())
      .get(`/liens/${creation.body.id}`)
      .expect(200);
    expect(apres.body.statut).toBe('SUPPRIME');
    expect(apres.body.supprime_le).toBeTypeOf('string');

    const redirection = await request(app.getHttpServer())
      .get('/suppr01')
      .expect(410);
    attendreProbleme(redirection);
    expect(redirection.body.code).toBe('LIEN_INDISPONIBLE');

    await request(app.getHttpServer())
      .delete(`/liens/${creation.body.id}`)
      .expect(204);

    const inconnu = await request(app.getHttpServer())
      .delete('/liens/0f8fad5b-d9cb-469f-a165-70867728950e')
      .expect(404);
    attendreProbleme(inconnu);
  });

  it('GET /{code} redirige un lien actif en 302 et compte le clic', async () => {
    await poster({
      url_originale: 'https://example.com/cible',
      code: 'actif01',
    }).expect(201);

    await request(app.getHttpServer())
      .get('/actif01')
      .expect(302)
      .expect('Location', 'https://example.com/cible')
      .expect('Cache-Control', 'no-store');
  });

  it('GET /{code} renvoie 404 pour un code inconnu', async () => {
    const reponse = await request(app.getHttpServer())
      .get('/inconnu1')
      .expect(404);
    attendreProbleme(reponse);
    expect(reponse.body.code).toBe('LIEN_INTROUVABLE');
  });

  it('GET /{code} renvoie 410 pour un lien expiré', async () => {
    await poster({
      url_originale: 'https://example.com/a',
      code: 'expire1',
      expire_le: '2030-01-01T00:00:00.000Z',
    }).expect(201);

    await db.query(
      `UPDATE liens
       SET cree_le = now() - interval '2 days',
           expire_le = now() - interval '1 day'
       WHERE code = 'expire1'`,
    );

    const reponse = await request(app.getHttpServer())
      .get('/expire1')
      .expect(410);
    attendreProbleme(reponse);
    expect(reponse.body.code).toBe('LIEN_INDISPONIBLE');
  });
});
