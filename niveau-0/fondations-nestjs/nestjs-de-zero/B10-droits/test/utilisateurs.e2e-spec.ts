import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import * as argon2 from 'argon2';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { Utilisateur } from '../src/base-de-donnees/entites/utilisateur.entity.js';
import { configurerApplication } from '../src/config/application.js';
import {
  arreterBaseDeTest,
  demarrerBaseDeTest,
  type BaseDeTest,
} from './support/base-de-test.js';

// Parcourt une réponse JSON et dit si une clé apparaît quelque part.
// Cela évite de ne regarder que le premier niveau : le hash pourrait être
// caché dans un objet imbriqué.
function contientCle(valeur: unknown, cle: string): boolean {
  if (Array.isArray(valeur)) {
    return valeur.some((element) => contientCle(element, cle));
  }

  if (typeof valeur === 'object' && valeur !== null) {
    return Object.entries(valeur).some(
      ([nom, contenu]) => nom === cle || contientCle(contenu, cle),
    );
  }

  return false;
}

// Ce test parle à un vrai PostgreSQL : il prouve la route, la validation,
// l'unicité de l'email, le hachage Argon2id et la sérialisation des réponses.
describe('B4 — comptes utilisateurs et sérialisation (e2e)', () => {
  let base: BaseDeTest;
  let app: INestApplication<App>;

  const email = 'nouveau@exemple.test';
  const motDePasse = 'un-mot-de-passe-solide-2026';

  beforeAll(async () => {
    base = await demarrerBaseDeTest();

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

  it('crée un compte et renvoie seulement la vue publique', async () => {
    const reponse = await request(app.getHttpServer())
      .post('/utilisateurs')
      .send({
        email: '  Nouveau@Exemple.Test ',
        nom: '  Nouveau  ',
        mot_de_passe: motDePasse,
      });

    expect(reponse.status).toBe(201);
    expect(reponse.body.donnees).toMatchObject({
      email,
      nom: 'Nouveau',
      role: 'utilisateur',
      statut: 'actif',
    });
    expect(typeof reponse.body.donnees.id).toBe('number');
    expect(reponse.body.donnees.mot_de_passe).toBeUndefined();
    expect(reponse.body.donnees.mot_de_passe_hash).toBeUndefined();
    expect(reponse.body.donnees.cree_le).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
    );
    expect(reponse.body.meta.chemin).toBe('/utilisateurs');
  });

  it('stocke un hash Argon2id, jamais le mot de passe en clair', async () => {
    const depot = base.dataSource.getRepository(Utilisateur);
    const ligne = await depot.findOneByOrFail({ email });

    expect(ligne.motDePasseHash).not.toBe(motDePasse);
    expect(ligne.motDePasseHash.startsWith('$argon2id$')).toBe(true);
    await expect(argon2.verify(ligne.motDePasseHash, motDePasse)).resolves.toBe(
      true,
    );
  });

  it('ne laisse jamais le hash sortir, même sur la lecture interne', async () => {
    const depot = base.dataSource.getRepository(Utilisateur);
    const ligne = await depot.findOneByOrFail({ email });

    const reponse = await request(app.getHttpServer()).get(
      `/utilisateurs/${ligne.id}`,
    );

    expect(reponse.status).toBe(200);
    expect(reponse.body.donnees).toMatchObject({
      id: Number(ligne.id),
      email,
      nom: 'Nouveau',
    });
    expect(contientCle(reponse.body, 'motDePasseHash')).toBe(false);
    expect(contientCle(reponse.body, 'mot_de_passe_hash')).toBe(false);
    expect(contientCle(reponse.body, 'mot_de_passe')).toBe(false);
    expect(JSON.stringify(reponse.body)).not.toContain(
      ligne.motDePasseHash,
    );
    expect(JSON.stringify(reponse.body)).not.toContain('$argon2id$');
  });

  it('refuse un email déjà utilisé avec 409 et un message clair', async () => {
    const reponse = await request(app.getHttpServer())
      .post('/utilisateurs')
      .send({
        email: 'NOUVEAU@exemple.test',
        nom: 'Autre personne',
        mot_de_passe: 'un-autre-mot-de-passe-2026',
      });

    expect(reponse.status).toBe(409);
    expect(reponse.headers['content-type']).toContain(
      'application/problem+json',
    );
    expect(reponse.body).toMatchObject({
      status: 409,
      title: 'Email déjà utilisé',
      detail: 'Un compte existe déjà avec cet email.',
    });

    const depot = base.dataSource.getRepository(Utilisateur);
    await expect(depot.countBy({ email })).resolves.toBe(1);
  });

  it('la base refuse deux emails identiques à la casse près', async () => {
    await expect(
      base.dataSource.query(
        `INSERT INTO utilisateur (email, nom, mot_de_passe_hash)
         VALUES ($1, $2, $3)`,
        ['NOUVEAU@EXEMPLE.TEST', 'Doublon direct', 'hash-de-test'],
      ),
    ).rejects.toThrow(/utilisateur_email_normalise_cle/);
  });

  it('refuse un email invalide avec le format d’erreur unique', async () => {
    const reponse = await request(app.getHttpServer())
      .post('/utilisateurs')
      .send({
        email: 'pas-un-email',
        nom: 'Camille',
        mot_de_passe: motDePasse,
      });

    expect(reponse.status).toBe(400);
    expect(reponse.headers['content-type']).toContain(
      'application/problem+json',
    );
    expect(reponse.body).toMatchObject({
      type: 'about:blank',
      title: 'Requête invalide',
      status: 400,
      detail: 'Le corps de la requête est invalide.',
      instance: '/utilisateurs',
    });
    expect(reponse.body.erreurs).toContain("L'email n'est pas valide.");
  });

  it('refuse un mot de passe trop court avec 400', async () => {
    const reponse = await request(app.getHttpServer())
      .post('/utilisateurs')
      .send({
        email: 'court@exemple.test',
        nom: 'Camille',
        mot_de_passe: 'trop-court',
      });

    expect(reponse.status).toBe(400);
    expect(reponse.body.status).toBe(400);
  });

  it('refuse un nom vide après nettoyage avec 400', async () => {
    const reponse = await request(app.getHttpServer())
      .post('/utilisateurs')
      .send({
        email: 'vide@exemple.test',
        nom: '   ',
        mot_de_passe: motDePasse,
      });

    expect(reponse.status).toBe(400);
    expect(reponse.body.status).toBe(400);
  });

  it('refuse une propriété inconnue avec 400', async () => {
    const reponse = await request(app.getHttpServer())
      .post('/utilisateurs')
      .send({
        email: 'inconnu@exemple.test',
        nom: 'Camille',
        mot_de_passe: motDePasse,
        role: 'admin',
      });

    expect(reponse.status).toBe(400);
    expect(reponse.body.status).toBe(400);
  });

  it('GET /utilisateurs/:id renvoie 404 au format unique', async () => {
    const reponse = await request(app.getHttpServer()).get(
      '/utilisateurs/999999',
    );

    expect(reponse.status).toBe(404);
    expect(reponse.headers['content-type']).toContain(
      'application/problem+json',
    );
    expect(reponse.body).toMatchObject({
      type: 'about:blank',
      title: 'Ressource introuvable',
      status: 404,
      instance: '/utilisateurs/999999',
    });
  });

  it('GET /utilisateurs/:id refuse un identifiant non entier', async () => {
    const reponse = await request(app.getHttpServer()).get(
      '/utilisateurs/abc',
    );

    expect(reponse.status).toBe(400);
    expect(reponse.headers['content-type']).toContain(
      'application/problem+json',
    );
  });
});
