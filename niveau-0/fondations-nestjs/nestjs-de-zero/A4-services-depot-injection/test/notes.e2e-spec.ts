import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';

// Tests e2e du CRUD des notes.
// On recrée l'application avant chaque test : le stockage en mémoire est
// ainsi vide et chaque identifiant recommence à 1.
describe('Notes (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('crée une note et renvoie 201 avec la note créée', async () => {
    const reponse = await request(app.getHttpServer())
      .post('/notes')
      .send({ titre: 'Courses', contenu: 'Acheter du pain' })
      .expect(201);

    expect(reponse.body).toMatchObject({
      id: 1,
      titre: 'Courses',
      contenu: 'Acheter du pain',
    });
    expect(typeof reponse.body.creeLe).toBe('string');
  });

  it('liste les notes', async () => {
    await request(app.getHttpServer())
      .post('/notes')
      .send({ titre: 'Une', contenu: 'Première' })
      .expect(201);
    await request(app.getHttpServer())
      .post('/notes')
      .send({ titre: 'Deux', contenu: 'Seconde' })
      .expect(201);

    const reponse = await request(app.getHttpServer())
      .get('/notes')
      .expect(200);

    expect(reponse.body).toHaveLength(2);
    expect(reponse.body[0]).toMatchObject({ id: 1, titre: 'Une' });
    expect(reponse.body[1]).toMatchObject({ id: 2, titre: 'Deux' });
  });

  it('lit une note par son identifiant', async () => {
    await request(app.getHttpServer())
      .post('/notes')
      .send({ titre: 'Lire', contenu: 'Le contenu' })
      .expect(201);

    const reponse = await request(app.getHttpServer())
      .get('/notes/1')
      .expect(200);

    expect(reponse.body).toMatchObject({ id: 1, titre: 'Lire' });
  });

  it('remplace une note avec PUT', async () => {
    await request(app.getHttpServer())
      .post('/notes')
      .send({ titre: 'Avant', contenu: 'Ancien' })
      .expect(201);

    const reponse = await request(app.getHttpServer())
      .put('/notes/1')
      .send({ titre: 'Après', contenu: 'Nouveau' })
      .expect(200);

    expect(reponse.body).toMatchObject({
      id: 1,
      titre: 'Après',
      contenu: 'Nouveau',
    });
  });

  it('supprime une note puis renvoie 404 à la lecture', async () => {
    await request(app.getHttpServer())
      .post('/notes')
      .send({ titre: 'À supprimer', contenu: '...' })
      .expect(201);

    await request(app.getHttpServer()).delete('/notes/1').expect(204);

    await request(app.getHttpServer()).get('/notes/1').expect(404);
  });

  it('renvoie 404 avec un message lisible pour une note inconnue', async () => {
    const reponse = await request(app.getHttpServer())
      .get('/notes/999')
      .expect(404);

    expect(reponse.body.message).toBe('La note 999 est introuvable.');
  });

  it('renvoie 400 quand le paramètre id n’est pas un entier', async () => {
    await request(app.getHttpServer()).get('/notes/abc').expect(400);
  });
});
