import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../../src/app.module.js';
import { configurerApplication } from '../../../src/config/application.js';
import {
  arreterBaseDeTest,
  demarrerBaseDeTest,
  type BaseDeTest,
} from '../../support/base-de-test.js';

// Contexte partagé par un fichier de tests d'intégration.
// La base PostgreSQL est démarrée une fois par fichier, les migrations sont
// appliquées, puis l'application Nest est branchée comme en production.
export interface ContexteIntegration {
  base: BaseDeTest;
  app: INestApplication<App>;
  fermer: () => Promise<void>;
}

export async function demarrerIntegration(): Promise<ContexteIntegration> {
  const base = await demarrerBaseDeTest();

  const moduleFixture: TestingModule = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = moduleFixture.createNestApplication();
  configurerApplication(app);
  await app.init();

  return {
    base,
    app,
    fermer: async () => {
      await app.close();
      await arreterBaseDeTest(base);
    },
  };
}

// Tables métier, dans un ordre lisible. `CASCADE` gère les clés étrangères et
// `RESTART IDENTITY` remet les identifiants à 1 : chaque test repart d'une base
// vide, sans dépendre de l'ordre d'exécution des autres tests.
const TABLES = [
  'emprunt',
  'materiel_categorie',
  'categorie',
  'materiel',
  'session_utilisateur',
  'tentative_connexion',
  'utilisateur',
] as const;

export async function nettoyerBase(base: BaseDeTest): Promise<void> {
  await base.dataSource.query(
    `TRUNCATE TABLE ${TABLES.join(', ')} RESTART IDENTITY CASCADE`,
  );
}
