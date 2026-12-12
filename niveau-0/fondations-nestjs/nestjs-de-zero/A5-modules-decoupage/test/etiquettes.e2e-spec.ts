import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';

// Tests e2e du CRUD des étiquettes.
// Chaque test recrée l'application : les dépôts en mémoire sont vides.
describe('Étiquettes (e2e)', () => {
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

  it('crée une étiquette et applique la couleur par défaut', async () => {
    const reponse = await request(app.getHttpServer())
      .post('/etiquettes')
      .send({ nom: 'Travail' })
      .expect(201);

    expect(reponse.body).toMatchObject({
      id: 1,
      nom: 'Travail',
      couleur: '#6b7280',
    });
  });

  it('liste les étiquettes', async () => {
    await request(app.getHttpServer())
      .post('/etiquettes')
      .send({ nom: 'Travail', couleur: '#ff0000' })
      .expect(201);
    await request(app.getHttpServer())
      .post('/etiquettes')
      .send({ nom: 'Maison', couleur: '#00ff00' })
      .expect(201);

    const reponse = await request(app.getHttpServer())
      .get('/etiquettes')
      .expect(200);

    expect(reponse.body).toHaveLength(2);
    expect(reponse.body[0]).toMatchObject({ id: 1, nom: 'Travail' });
    expect(reponse.body[1]).toMatchObject({ id: 2, nom: 'Maison' });
  });

  it('lit une étiquette par son identifiant', async () => {
    await request(app.getHttpServer())
      .post('/etiquettes')
      .send({ nom: 'Lire' })
      .expect(201);

    const reponse = await request(app.getHttpServer())
      .get('/etiquettes/1')
      .expect(200);

    expect(reponse.body.nom).toBe('Lire');
  });

  it('remplace une étiquette avec PUT', async () => {
    await request(app.getHttpServer())
      .post('/etiquettes')
      .send({ nom: 'Avant', couleur: '#111111' })
      .expect(201);

    const reponse = await request(app.getHttpServer())
      .put('/etiquettes/1')
      .send({ nom: 'Après', couleur: '#222222' })
      .expect(200);

    expect(reponse.body).toMatchObject({
      id: 1,
      nom: 'Après',
      couleur: '#222222',
    });
  });

  it('supprime une étiquette puis renvoie 404', async () => {
    await request(app.getHttpServer())
      .post('/etiquettes')
      .send({ nom: 'À supprimer' })
      .expect(201);

    await request(app.getHttpServer()).delete('/etiquettes/1').expect(204);

    await request(app.getHttpServer()).get('/etiquettes/1').expect(404);
  });

  it('renvoie 404 avec un message lisible pour une étiquette inconnue', async () => {
    const reponse = await request(app.getHttpServer())
      .get('/etiquettes/999')
      .expect(404);

    expect(reponse.body.message).toBe("L'étiquette 999 est introuvable.");
  });

  it('renvoie 400 quand le paramètre id n’est pas un entier', async () => {
    await request(app.getHttpServer()).get('/etiquettes/abc').expect(400);
  });
});
