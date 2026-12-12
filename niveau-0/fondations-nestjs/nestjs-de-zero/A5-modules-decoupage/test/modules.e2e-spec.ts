import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';

// Tests e2e des frontières entre modules.
// Le module des notes utilise le service exporté par le module des
// étiquettes pour vérifier qu'une étiquette existe réellement.
describe('Modules notes et étiquettes (e2e)', () => {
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

  it('accepte une note qui référence une étiquette existante', async () => {
    const etiquette = await request(app.getHttpServer())
      .post('/etiquettes')
      .send({ nom: 'Travail' })
      .expect(201);

    const note = await request(app.getHttpServer())
      .post('/notes')
      .send({
        titre: 'Réunion',
        contenu: 'Préparer les slides',
        etiquetteIds: [etiquette.body.id],
      })
      .expect(201);

    expect(note.body.etiquetteIds).toEqual([etiquette.body.id]);
  });

  it('refuse une note qui référence une étiquette inconnue', async () => {
    const reponse = await request(app.getHttpServer())
      .post('/notes')
      .send({
        titre: 'Réunion',
        contenu: 'Préparer les slides',
        etiquetteIds: [999],
      })
      .expect(404);

    expect(reponse.body.message).toBe("L'étiquette 999 est introuvable.");
  });

  it('refuse un identifiant d’étiquette qui n’est pas un entier', async () => {
    const reponse = await request(app.getHttpServer())
      .post('/notes')
      .send({
        titre: 'Réunion',
        contenu: 'Préparer les slides',
        etiquetteIds: ['abc'],
      })
      .expect(400);

    expect(reponse.body.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ champ: 'etiquetteIds' }),
      ]),
    );
  });

  it('refuse deux fois le même identifiant', async () => {
    const reponse = await request(app.getHttpServer())
      .post('/notes')
      .send({
        titre: 'Réunion',
        contenu: 'Préparer les slides',
        etiquetteIds: [1, 1],
      })
      .expect(400);

    expect(reponse.body.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ champ: 'etiquetteIds' }),
      ]),
    );
  });
});
