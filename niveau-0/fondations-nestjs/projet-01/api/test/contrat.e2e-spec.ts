import { readFileSync } from 'node:fs';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { creerApplicationTest } from './support/application-test.js';

interface OperationOpenApi {
  operationId?: string;
  responses?: Record<string, unknown>;
}

interface DocumentOpenApi {
  paths: Record<string, Record<string, OperationOpenApi>>;
}

const METHODES_HTTP = ['get', 'post', 'put', 'patch', 'delete'];

describe('contrat OpenAPI et Swagger (e2e)', () => {
  let app: INestApplication;
  const contrat = parse(
    readFileSync(new URL('../../openapi.yaml', import.meta.url), 'utf8'),
  ) as DocumentOpenApi;

  beforeEach(async () => {
    ({ app } = await creerApplicationTest());
  });

  afterEach(async () => {
    await app.close();
  });

  it('sert la documentation Swagger générée', async () => {
    await request(app.getHttpServer()).get('/docs-json').expect(200);
    await request(app.getHttpServer()).get('/docs').expect(200);
  });

  it('expose exactement les chemins du contrat', async () => {
    const reponse = await request(app.getHttpServer())
      .get('/docs-json')
      .expect(200);

    const cheminsContrat = Object.keys(contrat.paths).sort();
    const cheminsSwagger = Object.keys(
      reponse.body.paths as Record<string, unknown>,
    ).sort();

    expect(cheminsSwagger).toEqual(cheminsContrat);
  });

  it('expose chaque opération du contrat avec un cas heureux et un cas d’erreur', async () => {
    const reponse = await request(app.getHttpServer())
      .get('/docs-json')
      .expect(200);

    for (const [chemin, operations] of Object.entries(contrat.paths)) {
      for (const [methode, operation] of Object.entries(operations)) {
        if (!METHODES_HTTP.includes(methode)) {
          continue;
        }

        const generee = reponse.body.paths[chemin]?.[methode] as
          | OperationOpenApi
          | undefined;

        expect(generee, `${methode.toUpperCase()} ${chemin}`).toBeDefined();
        if (operation.operationId) {
          expect(generee?.operationId).toBe(operation.operationId);
        }

        const statuts = Object.keys(generee?.responses ?? {});
        const succes = statuts.some((statut) => /^[23]/.test(statut));
        const erreur = statuts.some((statut) =>
          /^[45]/.test(statut),
        );
        expect(succes, `${methode.toUpperCase()} ${chemin} sans 2xx`).toBe(
          true,
        );
        expect(erreur, `${methode.toUpperCase()} ${chemin} sans 4xx/5xx`).toBe(
          true,
        );
      }
    }
  });
});
