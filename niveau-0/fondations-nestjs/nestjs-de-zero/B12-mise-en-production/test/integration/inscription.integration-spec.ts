import * as argon2 from 'argon2';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Utilisateur } from '../../src/base-de-donnees/entites/utilisateur.entity.js';
import {
  MOT_DE_PASSE_FABRIQUE,
  creerUtilisateur,
} from './support/fabriques.js';
import {
  demarrerIntegration,
  nettoyerBase,
  type ContexteIntegration,
} from './support/contexte.js';

// Ce fichier prouve le parcours d'inscription contre un vrai PostgreSQL :
// validation, hachage Argon2id, contrainte d'unicité et forme de réponse.
// Les tables sont vidées avant chaque test : aucun test ne dépend d'un autre.
describe('B7 — inscription et contraintes réelles', () => {
  let contexte: ContexteIntegration;

  beforeAll(async () => {
    contexte = await demarrerIntegration();
  }, 120000);

  beforeEach(async () => {
    await nettoyerBase(contexte.base);
  });

  afterAll(async () => {
    if (contexte) {
      await contexte.fermer();
    }
  }, 120000);

  it('inscrit un compte, normalise les champs et stocke un hash Argon2id', async () => {
    const reponse = await request(contexte.app.getHttpServer())
      .post('/utilisateurs')
      .send({
        email: '  Inscription@Exemple.Test ',
        nom: '  Camille  ',
        mot_de_passe: MOT_DE_PASSE_FABRIQUE,
      });

    expect(reponse.status).toBe(201);
    expect(reponse.body.donnees).toMatchObject({
      email: 'inscription@exemple.test',
      nom: 'Camille',
      role: 'utilisateur',
      statut: 'actif',
    });
    expect(typeof reponse.body.donnees.id).toBe('number');
    expect(reponse.body.donnees.mot_de_passe).toBeUndefined();
    expect(reponse.body.donnees.mot_de_passe_hash).toBeUndefined();
    expect(reponse.body.meta.chemin).toBe('/utilisateurs');

    const depots = contexte.base.dataSource.getRepository(Utilisateur);
    const ligne = await depots.findOneByOrFail({
      email: 'inscription@exemple.test',
    });

    expect(ligne.motDePasseHash).not.toBe(MOT_DE_PASSE_FABRIQUE);
    expect(ligne.motDePasseHash.startsWith('$argon2id$')).toBe(true);
    await expect(
      argon2.verify(ligne.motDePasseHash, MOT_DE_PASSE_FABRIQUE),
    ).resolves.toBe(true);
  });

  it('refuse un email déjà pris, même écrit avec une autre casse', async () => {
    await creerUtilisateur(contexte.base.dataSource, {
      email: 'deja@exemple.test',
    });

    const reponse = await request(contexte.app.getHttpServer())
      .post('/utilisateurs')
      .send({
        email: 'DEJA@exemple.test',
        nom: 'Autre personne',
        mot_de_passe: MOT_DE_PASSE_FABRIQUE,
      });

    expect(reponse.status).toBe(409);
    expect(reponse.headers['content-type']).toContain(
      'application/problem+json',
    );
    expect(reponse.body).toMatchObject({
      title: 'Email déjà utilisé',
      status: 409,
      detail: 'Un compte existe déjà avec cet email.',
    });

    const depots = contexte.base.dataSource.getRepository(Utilisateur);
    await expect(
      depots.countBy({ email: 'deja@exemple.test' }),
    ).resolves.toBe(1);
  });

  it('refuse un corps invalide au format RFC 9457', async () => {
    const reponse = await request(contexte.app.getHttpServer())
      .post('/utilisateurs')
      .send({
        email: 'pas-un-email',
        nom: '   ',
        mot_de_passe: 'court',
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
    expect(reponse.body.erreurs).toEqual(
      expect.arrayContaining([
        "L'email n'est pas valide.",
        'Le nom doit contenir entre 1 et 120 caractères.',
        'Le mot de passe doit contenir au moins 12 caractères.',
      ]),
    );
  });

  it('laisse PostgreSQL refuser un doublon direct à la casse près', async () => {
    await creerUtilisateur(contexte.base.dataSource, {
      email: 'index@exemple.test',
    });

    await expect(
      contexte.base.dataSource.query(
        `INSERT INTO utilisateur (email, nom, mot_de_passe_hash)
         VALUES ($1, $2, $3)`,
        ['INDEX@EXEMPLE.TEST', 'Doublon direct', 'hash-de-test'],
      ),
    ).rejects.toThrow(/utilisateur_email_normalise_cle/);
  });

  it('relit un compte par la route publique sans laisser sortir le hash', async () => {
    const creation = await request(contexte.app.getHttpServer())
      .post('/utilisateurs')
      .send({
        email: 'lecture@exemple.test',
        nom: 'Camille',
        mot_de_passe: MOT_DE_PASSE_FABRIQUE,
      });

    const reponse = await request(contexte.app.getHttpServer()).get(
      `/utilisateurs/${creation.body.donnees.id}`,
    );

    expect(reponse.status).toBe(200);
    expect(reponse.body.donnees).toMatchObject({
      id: creation.body.donnees.id,
      email: 'lecture@exemple.test',
      nom: 'Camille',
    });
    expect(JSON.stringify(reponse.body)).not.toContain('$argon2id$');
    expect(JSON.stringify(reponse.body)).not.toContain('motDePasseHash');
  });
});
