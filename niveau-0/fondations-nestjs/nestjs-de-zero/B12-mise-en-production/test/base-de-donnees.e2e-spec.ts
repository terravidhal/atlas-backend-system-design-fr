import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { Materiel } from '../src/base-de-donnees/entites/materiel.entity.js';
import { configurerApplication } from '../src/config/application.js';
import { seedDonneesDeDemonstration } from '../src/seed/donnees-demonstration.js';
import {
  arreterBaseDeTest,
  demarrerBaseDeTest,
  type BaseDeTest,
} from './support/base-de-test.js';

// Ce test parle à un vrai PostgreSQL : il prouve les migrations, les
// contraintes, la pagination et le format de réponse, pas un faux serveur.
describe('B4 — base de données et réponses (e2e)', () => {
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
    expect(reponse.body.meta.horodatage).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
    );
  });

  it('GET /sante/pret confirme que PostgreSQL répond', async () => {
    const reponse = await request(app.getHttpServer()).get('/sante/pret');

    expect(reponse.status).toBe(200);
    expect(reponse.body.donnees).toEqual({ statut: 'ok', base: 'ok' });
    expect(reponse.body.meta).toMatchObject({
      chemin: '/sante/pret',
      methode: 'GET',
    });
  });

  it('ajoute l’en-tête de temps de réponse', async () => {
    const reponse = await request(app.getHttpServer()).get('/sante');

    expect(reponse.headers['x-reponse-temps']).toMatch(/^\d+(\.\d+)? ms$/);
  });

  it('GET /materiels pagine les matériels visibles', async () => {
    const reponse = await request(app.getHttpServer()).get('/materiels');

    expect(reponse.status).toBe(200);
    expect(reponse.body.donnees.pagination).toEqual({
      page: 1,
      taille: 10,
      total: 3,
      nombre_pages: 1,
    });

    const elements = reponse.body.donnees.elements;
    expect(elements).toHaveLength(3);

    const noms = elements.map((materiel: { nom: string }) => materiel.nom);
    expect(noms).toEqual(
      expect.arrayContaining(['Perceuse', 'Échelle', 'Machine à raclette']),
    );
    expect(noms).not.toContain('Appareil à fondue');
    expect(typeof elements[0].id).toBe('number');

    // B9 : le propriétaire et les catégories sont chargés explicitement par
    // le dépôt, pas par `eager`.
    const perceuse = elements.find(
      (materiel: { nom: string }) => materiel.nom === 'Perceuse',
    );
    expect(perceuse.proprietaire).toEqual({ id: 1, nom: 'Camille' });
    expect(perceuse.categories).toEqual([
      { id: 1, nom: 'Outillage', slug: 'outillage' },
    ]);
  });

  it('GET /materiels filtre par catégorie sans requête par matériel', async () => {
    const reponse = await request(app.getHttpServer()).get(
      '/materiels?categorie=cuisine',
    );

    expect(reponse.status).toBe(200);
    expect(reponse.body.donnees.pagination).toEqual({
      page: 1,
      taille: 10,
      total: 1,
      nombre_pages: 1,
    });
    expect(reponse.body.donnees.elements).toHaveLength(1);
    expect(reponse.body.donnees.elements[0].nom).toBe('Machine à raclette');
    expect(reponse.body.donnees.elements[0].categories).toEqual([
      { id: 2, nom: 'Cuisine', slug: 'cuisine' },
    ]);
  });

  it('GET /materiels refuse une catégorie qui n’est pas un slug', async () => {
    const reponse = await request(app.getHttpServer()).get(
      '/materiels?categorie=Outillage!',
    );

    expect(reponse.status).toBe(400);
    expect(reponse.headers['content-type']).toContain(
      'application/problem+json',
    );
    expect(reponse.body.title).toBe('Requête invalide');
  });

  it('GET /materiels respecte page et taille', async () => {
    const reponse = await request(app.getHttpServer()).get(
      '/materiels?page=2&taille=2',
    );

    expect(reponse.status).toBe(200);
    expect(reponse.body.donnees.elements).toHaveLength(1);
    expect(reponse.body.donnees.pagination).toEqual({
      page: 2,
      taille: 2,
      total: 3,
      nombre_pages: 2,
    });
  });

  it('GET /materiels refuse une pagination invalide avec le format unique', async () => {
    const reponse = await request(app.getHttpServer()).get('/materiels?page=0');

    expect(reponse.status).toBe(400);
    expect(reponse.headers['content-type']).toContain(
      'application/problem+json',
    );
    expect(reponse.body).toMatchObject({
      type: 'about:blank',
      title: 'Requête invalide',
      status: 400,
      detail: 'Le corps de la requête est invalide.',
      instance: '/materiels?page=0',
    });
    expect(reponse.body.erreurs).toContain(
      'Le numéro de page doit être au moins 1.',
    );
  });

  it('GET /materiels/:id renvoie une fiche', async () => {
    const liste = await request(app.getHttpServer()).get('/materiels');
    const perceuse = liste.body.donnees.elements.find(
      (materiel: { nom: string }) => materiel.nom === 'Perceuse',
    );

    const reponse = await request(app.getHttpServer()).get(
      `/materiels/${perceuse.id}`,
    );

    expect(reponse.status).toBe(200);
    expect(reponse.body.donnees.nom).toBe('Perceuse');
    expect(reponse.body.donnees.description).toBe(
      'Avec sa boîte et ses forets.',
    );
  });

  it('GET /materiels/:id renvoie 404 pour une fiche masquée ou absente', async () => {
    const materielMasque = await base.dataSource
      .getRepository(Materiel)
      .findOneBy({ nom: 'Appareil à fondue' });

    const reponse = await request(app.getHttpServer()).get(
      `/materiels/${materielMasque?.id}`,
    );

    expect(reponse.status).toBe(404);
    expect(reponse.body).toMatchObject({
      title: 'Ressource introuvable',
      status: 404,
      instance: `/materiels/${materielMasque?.id}`,
    });
  });

  it('GET /materiels/:id refuse un identifiant non entier', async () => {
    const reponse = await request(app.getHttpServer()).get('/materiels/abc');

    expect(reponse.status).toBe(400);
    expect(reponse.headers['content-type']).toContain(
      'application/problem+json',
    );
  });

  it('le seed est idempotent', async () => {
    const depot = base.dataSource.getRepository(Materiel);
    const avant = await depot.count();

    await seedDonneesDeDemonstration(base.dataSource);

    await expect(depot.count()).resolves.toBe(avant);
  });

  it('la contrainte empêche deux emprunts actifs qui se chevauchent', async () => {
    const [perceuse] = await base.dataSource.query<{ id: string }[]>(
      'SELECT id FROM materiel WHERE nom = $1',
      ['Perceuse'],
    );
    const [morgan] = await base.dataSource.query<{ id: string }[]>(
      'SELECT id FROM utilisateur WHERE email = $1',
      ['morgan@exemple.test'],
    );

    // La perceuse est déjà réservée du 10 au 17 décembre par le seed.
    // Une deuxième demande active sur la même période doit être refusée.
    await expect(
      base.dataSource.query(
        `INSERT INTO emprunt
           (materiel_id, emprunteur_id, debut_le, retour_prevu_le, statut)
         VALUES ($1, $2, $3, $4, $5)`,
        [perceuse.id, morgan.id, '2026-12-12', '2026-12-14', 'en_attente'],
      ),
    ).rejects.toThrow(/pas_de_chevauchement/);
  });
});
