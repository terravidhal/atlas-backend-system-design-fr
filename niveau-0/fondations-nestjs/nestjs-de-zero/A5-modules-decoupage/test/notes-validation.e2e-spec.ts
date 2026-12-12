import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';

// Tests e2e de la validation.
// Le but est de prouver que le client reçoit un 400 lisible, avec le champ
// fautif et un message en français, au lieu d'une note invalide en base.
describe('Validation des notes (e2e)', () => {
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

  it('refuse une création sans titre', async () => {
    const reponse = await request(app.getHttpServer())
      .post('/notes')
      .send({ contenu: 'Un contenu valide' })
      .expect(400);

    expect(reponse.body.message).toBe(
      'La requête contient des données invalides.',
    );
    expect(reponse.body.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          champ: 'titre',
          messages: expect.arrayContaining(['Le titre est obligatoire.']),
        }),
      ]),
    );
  });

  it('refuse une création sans contenu', async () => {
    const reponse = await request(app.getHttpServer())
      .post('/notes')
      .send({ titre: 'Un titre valide' })
      .expect(400);

    expect(reponse.body.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          champ: 'contenu',
          messages: expect.arrayContaining(['Le contenu est obligatoire.']),
        }),
      ]),
    );
  });

  it('refuse un titre vide', async () => {
    const reponse = await request(app.getHttpServer())
      .post('/notes')
      .send({ titre: '', contenu: 'Un contenu valide' })
      .expect(400);

    expect(reponse.body.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          champ: 'titre',
          messages: expect.arrayContaining(['Le titre est obligatoire.']),
        }),
      ]),
    );
  });

  it('refuse un titre trop long', async () => {
    const reponse = await request(app.getHttpServer())
      .post('/notes')
      .send({ titre: 'a'.repeat(121), contenu: 'Un contenu valide' })
      .expect(400);

    expect(reponse.body.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          champ: 'titre',
          messages: expect.arrayContaining([
            'Le titre ne doit pas dépasser 120 caractères.',
          ]),
        }),
      ]),
    );
  });

  it('refuse un titre qui n’est pas une chaîne', async () => {
    const reponse = await request(app.getHttpServer())
      .post('/notes')
      .send({ titre: 42, contenu: 'Un contenu valide' })
      .expect(400);

    expect(reponse.body.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          champ: 'titre',
          messages: expect.arrayContaining([
            'Le titre doit être une chaîne de caractères.',
          ]),
        }),
      ]),
    );
  });

  it('refuse un champ inconnu avec un message en français', async () => {
    const reponse = await request(app.getHttpServer())
      .post('/notes')
      .send({
        titre: 'Un titre valide',
        contenu: 'Un contenu valide',
        inconnu: 'valeur',
      })
      .expect(400);

    expect(reponse.body.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          champ: 'inconnu',
          messages: expect.arrayContaining([
            "Le champ « inconnu » n'est pas autorisé.",
          ]),
        }),
      ]),
    );
  });

  it('refuse un remplacement sans contenu', async () => {
    await request(app.getHttpServer())
      .post('/notes')
      .send({ titre: 'Titre', contenu: 'Contenu' })
      .expect(201);

    const reponse = await request(app.getHttpServer())
      .put('/notes/1')
      .send({ titre: 'Nouveau titre' })
      .expect(400);

    expect(reponse.body.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ champ: 'contenu' }),
      ]),
    );
  });

  it('accepte un corps valide et conserve la note', async () => {
    await request(app.getHttpServer())
      .post('/notes')
      .send({ titre: 'Titre valide', contenu: 'Contenu valide' })
      .expect(201);

    const reponse = await request(app.getHttpServer())
      .get('/notes/1')
      .expect(200);

    expect(reponse.body).toMatchObject({
      id: 1,
      titre: 'Titre valide',
      contenu: 'Contenu valide',
    });
  });
});
