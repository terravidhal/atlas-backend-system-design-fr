import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { SessionUtilisateur } from '../../src/base-de-donnees/entites/session-utilisateur.entity.js';
import {
  creerEmprunt,
  creerMateriel,
  creerUtilisateur,
} from './support/fabriques.js';
import {
  demarrerIntegration,
  nettoyerBase,
  type ContexteIntegration,
} from './support/contexte.js';

describe('B7 — catalogue et schéma réels', () => {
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

  it('a appliqué toutes les migrations au démarrage', async () => {
    await expect(contexte.base.dataSource.showMigrations()).resolves.toBe(
      false,
    );

    const [{ nombre }] = await contexte.base.dataSource.query<
      { nombre: number }[]
    >('SELECT count(*)::int AS nombre FROM migrations');
    // Cinq migrations de B2 à B9, celle des rôles de B10, puis les index de B11.
    expect(nombre).toBe(7);

    const [{ extension }] = await contexte.base.dataSource.query<
      { extension: number }[]
    >(
      `SELECT count(*)::int AS extension
         FROM pg_extension
        WHERE extname = 'btree_gist'`,
    );
    expect(extension).toBe(1);
  });

  it('liste seulement les matériels visibles et pagine en SQL', async () => {
    const proprietaire = await creerUtilisateur(contexte.base.dataSource, {
      email: 'proprietaire@exemple.test',
      nom: 'Camille',
    });

    await creerMateriel(contexte.base.dataSource, {
      proprietaireId: proprietaire.id,
      nom: 'Perceuse',
      description: 'Avec sa boîte et ses forets.',
    });
    await creerMateriel(contexte.base.dataSource, {
      proprietaireId: proprietaire.id,
      nom: 'Échelle',
      description: 'Échelle pliante de deux mètres.',
    });
    await creerMateriel(contexte.base.dataSource, {
      proprietaireId: proprietaire.id,
      nom: 'Machine à raclette',
      etat: 'neuf',
    });
    await creerMateriel(contexte.base.dataSource, {
      proprietaireId: proprietaire.id,
      nom: 'Appareil à fondue',
      masqueLe: new Date('2026-12-01T10:00:00Z'),
    });

    const reponse = await request(contexte.app.getHttpServer()).get(
      '/materiels',
    );

    expect(reponse.status).toBe(200);
    expect(reponse.body.donnees.pagination).toEqual({
      page: 1,
      taille: 10,
      total: 3,
      nombre_pages: 1,
    });

    const noms = reponse.body.donnees.elements.map(
      (materiel: { nom: string }) => materiel.nom,
    );
    expect(noms).toEqual(
      expect.arrayContaining(['Perceuse', 'Échelle', 'Machine à raclette']),
    );
    expect(noms).not.toContain('Appareil à fondue');

    const pageDeux = await request(contexte.app.getHttpServer()).get(
      '/materiels?page=2&taille=2',
    );

    expect(pageDeux.status).toBe(200);
    expect(pageDeux.body.donnees.elements).toHaveLength(1);
    expect(pageDeux.body.donnees.pagination).toEqual({
      page: 2,
      taille: 2,
      total: 3,
      nombre_pages: 2,
    });
  });

  it('renvoie 404 pour un matériel masqué', async () => {
    const proprietaire = await creerUtilisateur(contexte.base.dataSource, {
      email: 'masque@exemple.test',
    });
    const masque = await creerMateriel(contexte.base.dataSource, {
      proprietaireId: proprietaire.id,
      nom: 'Appareil à fondue',
      masqueLe: new Date('2026-12-01T10:00:00Z'),
    });

    const reponse = await request(contexte.app.getHttpServer()).get(
      `/materiels/${masque.id}`,
    );

    expect(reponse.status).toBe(404);
    expect(reponse.headers['content-type']).toContain(
      'application/problem+json',
    );
    expect(reponse.body.title).toBe('Ressource introuvable');
  });

  it('empêche deux emprunts actifs qui se chevauchent', async () => {
    const proprietaire = await creerUtilisateur(contexte.base.dataSource, {
      email: 'preteur@exemple.test',
    });
    const emprunteur = await creerUtilisateur(contexte.base.dataSource, {
      email: 'emprunteur@exemple.test',
    });
    const perceuse = await creerMateriel(contexte.base.dataSource, {
      proprietaireId: proprietaire.id,
      nom: 'Perceuse',
    });

    await creerEmprunt(contexte.base.dataSource, {
      materielId: perceuse.id,
      emprunteurId: emprunteur.id,
      debutLe: '2026-03-10',
      retourPrevuLe: '2026-03-17',
    });

    await expect(
      creerEmprunt(contexte.base.dataSource, {
        materielId: perceuse.id,
        emprunteurId: emprunteur.id,
        debutLe: '2026-03-12',
        retourPrevuLe: '2026-03-14',
      }),
    ).rejects.toThrow(/pas_de_chevauchement/);
  });

  it('autorise un emprunt qui ne chevauche plus un emprunt annulé', async () => {
    const proprietaire = await creerUtilisateur(contexte.base.dataSource, {
      email: 'preteur-annule@exemple.test',
    });
    const emprunteur = await creerUtilisateur(contexte.base.dataSource, {
      email: 'emprunteur-annule@exemple.test',
    });
    const perceuse = await creerMateriel(contexte.base.dataSource, {
      proprietaireId: proprietaire.id,
      nom: 'Perceuse',
    });

    await creerEmprunt(contexte.base.dataSource, {
      materielId: perceuse.id,
      emprunteurId: emprunteur.id,
      debutLe: '2026-03-10',
      retourPrevuLe: '2026-03-17',
      statut: 'annule',
    });

    const second = await creerEmprunt(contexte.base.dataSource, {
      materielId: perceuse.id,
      emprunteurId: emprunteur.id,
      debutLe: '2026-03-12',
      retourPrevuLe: '2026-03-14',
    });

    expect(second.statut).toBe('en_attente');
  });

  it('supprime les sessions quand le compte est supprimé', async () => {
    const utilisateur = await creerUtilisateur(contexte.base.dataSource, {
      email: 'cascade@exemple.test',
    });

    await contexte.base.dataSource.query(
      `INSERT INTO session_utilisateur (utilisateur_id, jeton_hash, expire_le)
       VALUES ($1, $2, now() + interval '1 hour')`,
      [utilisateur.id, 'empreinte-de-test'],
    );

    const sessions = contexte.base.dataSource.getRepository(SessionUtilisateur);
    await expect(sessions.count()).resolves.toBe(1);

    await contexte.base.dataSource.query(
      'DELETE FROM utilisateur WHERE id = $1',
      [utilisateur.id],
    );

    await expect(sessions.count()).resolves.toBe(0);
  });
});
