import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';

// Tests e2e de la validation des étiquettes.
// Ils prouvent que le module des étiquettes réutilise le ValidationPipe
// global et produit le même format d'erreur que les notes.
describe('Validation des étiquettes (e2e)', () => {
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

  it('refuse une création sans nom', async () => {
    const reponse = await request(app.getHttpServer())
      .post('/etiquettes')
      .send({ couleur: '#ffffff' })
      .expect(400);

    expect(reponse.body.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          champ: 'nom',
          messages: expect.arrayContaining(['Le nom est obligatoire.']),
        }),
      ]),
    );
  });

  it('refuse un nom vide', async () => {
    const reponse = await request(app.getHttpServer())
      .post('/etiquettes')
      .send({ nom: '' })
      .expect(400);

    expect(reponse.body.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ champ: 'nom' }),
      ]),
    );
  });

  it('refuse un nom trop long', async () => {
    const reponse = await request(app.getHttpServer())
      .post('/etiquettes')
      .send({ nom: 'a'.repeat(41) })
      .expect(400);

    expect(reponse.body.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          champ: 'nom',
          messages: expect.arrayContaining([
            'Le nom ne doit pas dépasser 40 caractères.',
          ]),
        }),
      ]),
    );
  });

  it('refuse une couleur qui n’est pas hexadécimale', async () => {
    const reponse = await request(app.getHttpServer())
      .post('/etiquettes')
      .send({ nom: 'Valide', couleur: 'rouge' })
      .expect(400);

    expect(reponse.body.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          champ: 'couleur',
          messages: expect.arrayContaining([
            'La couleur doit ressembler à #a1b2c3.',
          ]),
        }),
      ]),
    );
  });

  it('refuse un champ inconnu', async () => {
    const reponse = await request(app.getHttpServer())
      .post('/etiquettes')
      .send({ nom: 'Valide', inconnu: 'valeur' })
      .expect(400);

    expect(reponse.body.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ champ: 'inconnu' }),
      ]),
    );
  });

  it('accepte une couleur valide', async () => {
    const reponse = await request(app.getHttpServer())
      .post('/etiquettes')
      .send({ nom: 'Valide', couleur: '#A1B2C3' })
      .expect(201);

    expect(reponse.body.couleur).toBe('#A1B2C3');
  });
});
