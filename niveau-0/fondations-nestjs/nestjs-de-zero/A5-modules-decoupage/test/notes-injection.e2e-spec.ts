import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { DEPOT_NOTES } from '../src/notes/depot-notes.js';
import { FauxDepotNotes } from './support/faux-depot-notes.js';

// Test e2e de l'injection de dépendances.
// On importe le vrai AppModule, puis on remplace seulement le provider
// DEPOT_NOTES par un faux dépôt. Le contrôleur, le service et la validation
// restent exactement ceux de l'application.
describe('Injection du dépôt des notes (e2e)', () => {
  let app: INestApplication<App>;
  let fauxDepot: FauxDepotNotes;

  beforeEach(async () => {
    fauxDepot = new FauxDepotNotes();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(DEPOT_NOTES)
      .useValue(fauxDepot)
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('utilise le faux dépôt à la place du dépôt mémoire', async () => {
    const reponse = await request(app.getHttpServer())
      .post('/notes')
      .send({ titre: 'Injection', contenu: 'Le faux dépôt reçoit la note' })
      .expect(201);

    expect(reponse.body).toMatchObject({ id: 1, titre: 'Injection' });
    expect(fauxDepot.notes).toHaveLength(1);
    expect(fauxDepot.notes[0]).toMatchObject({ titre: 'Injection' });
  });

  it('sert les lectures depuis le faux dépôt', async () => {
    fauxDepot.notes.push({
      id: 9,
      titre: 'Déjà là',
      contenu: 'Écrite directement dans le faux dépôt',
      etiquetteIds: [],
      creeLe: new Date().toISOString(),
      modifieLe: new Date().toISOString(),
    });

    const reponse = await request(app.getHttpServer())
      .get('/notes/9')
      .expect(200);

    expect(reponse.body.titre).toBe('Déjà là');
  });
});
