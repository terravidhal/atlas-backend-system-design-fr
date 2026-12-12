import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { Materiel } from '../src/base-de-donnees/entites/materiel.entity.js';
import { seedDonneesDeDemonstration } from '../src/seed/donnees-demonstration.js';
import {
  arreterBaseDeTest,
  demarrerBaseDeTest,
  type BaseDeTest,
} from './support/base-de-test.js';

// Ce test parle à un vrai PostgreSQL : il prouve les migrations, les
// contraintes et le dépôt branché sur la base, pas seulement le contrôleur.
describe('B2 — PostgreSQL réel (e2e)', () => {
  let base: BaseDeTest;
  let app: INestApplication<App>;

  beforeAll(async () => {
    base = await demarrerBaseDeTest();
    await seedDonneesDeDemonstration(base.dataSource);

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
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

  it('GET /sante répond toujours', async () => {
    const reponse = await request(app.getHttpServer()).get('/sante');

    expect(reponse.status).toBe(200);
    expect(reponse.body).toEqual({ statut: 'ok' });
  });

  it('GET /materiels ne renvoie que les matériels visibles', async () => {
    const reponse = await request(app.getHttpServer()).get('/materiels');

    expect(reponse.status).toBe(200);
    expect(Array.isArray(reponse.body)).toBe(true);
    expect(reponse.body).toHaveLength(3);

    const noms = reponse.body.map((materiel: { nom: string }) => materiel.nom);

    expect(noms).toEqual(
      expect.arrayContaining(['Perceuse', 'Échelle', 'Machine à raclette']),
    );
    expect(noms).not.toContain('Appareil à fondue');
    expect(typeof reponse.body[0].id).toBe('number');
  });

  it('GET /materiels/:id renvoie une fiche', async () => {
    const liste = await request(app.getHttpServer()).get('/materiels');
    const perceuse = liste.body.find(
      (materiel: { nom: string }) => materiel.nom === 'Perceuse',
    );

    const reponse = await request(app.getHttpServer()).get(
      `/materiels/${perceuse.id}`,
    );

    expect(reponse.status).toBe(200);
    expect(reponse.body.nom).toBe('Perceuse');
    expect(reponse.body.description).toBe('Avec sa boîte et ses forets.');
  });

  it('GET /materiels/:id renvoie 404 pour une fiche masquée ou absente', async () => {
    const materielMasque = await base.dataSource
      .getRepository(Materiel)
      .findOneBy({ nom: 'Appareil à fondue' });

    const reponse = await request(app.getHttpServer()).get(
      `/materiels/${materielMasque?.id}`,
    );

    expect(reponse.status).toBe(404);
  });

  it('GET /materiels/:id refuse un identifiant non entier', async () => {
    const reponse = await request(app.getHttpServer()).get('/materiels/abc');

    expect(reponse.status).toBe(400);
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
