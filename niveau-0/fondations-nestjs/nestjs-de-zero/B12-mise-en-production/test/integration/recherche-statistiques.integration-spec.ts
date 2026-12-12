import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { DataSource } from 'typeorm';
import {
  creerCategorie,
  creerMateriel,
  creerUtilisateur,
} from './support/fabriques.js';
import {
  demarrerIntegration,
  nettoyerBase,
  type ContexteIntegration,
} from './support/contexte.js';

interface Catalogue {
  camille: { id: string };
  alex: { id: string };
  outillage: { id: string };
  cuisine: { id: string };
  jardin: { id: string };
}

// Décor commun aux tests : deux propriétaires, trois catégories et sept
// matériels visibles plus une fiche masquée. Les noms choisis couvrent les
// accents, les espaces et les jokers SQL.
async function preparerCatalogue(base: ContexteIntegration): Promise<Catalogue> {
  const camille = await creerUtilisateur(base.base.dataSource, {
    email: 'camille@exemple.test',
    nom: 'Camille',
  });
  const alex = await creerUtilisateur(base.base.dataSource, {
    email: 'alex@exemple.test',
    nom: 'Alex',
  });
  const outillage = await creerCategorie(base.base.dataSource, {
    nom: 'Outillage',
    slug: 'outillage',
  });
  const cuisine = await creerCategorie(base.base.dataSource, {
    nom: 'Cuisine',
    slug: 'cuisine',
  });
  const jardin = await creerCategorie(base.base.dataSource, {
    nom: 'Jardin',
    slug: 'jardin',
  });

  await creerMateriel(base.base.dataSource, {
    proprietaireId: camille.id,
    nom: 'Perceuse à percussion',
    etat: 'bon',
    description: 'Avec sa boîte et ses forets.',
    categories: [outillage],
  });
  await creerMateriel(base.base.dataSource, {
    proprietaireId: camille.id,
    nom: 'Échelle pliante',
    etat: 'bon',
    description: 'Deux mètres.',
    categories: [outillage, jardin],
  });
  await creerMateriel(base.base.dataSource, {
    proprietaireId: alex.id,
    nom: 'Machine à raclette',
    etat: 'neuf',
    description: 'Pour huit personnes.',
    categories: [cuisine],
  });
  await creerMateriel(base.base.dataSource, {
    proprietaireId: alex.id,
    nom: 'Appareil à fondue',
    etat: 'use',
    description: 'Retiré du catalogue.',
    categories: [cuisine],
    masqueLe: new Date('2026-12-01T10:00:00Z'),
  });
  await creerMateriel(base.base.dataSource, {
    proprietaireId: camille.id,
    nom: 'Scie circulaire',
    etat: 'bon',
    description: null,
    categories: [outillage],
  });
  await creerMateriel(base.base.dataSource, {
    proprietaireId: alex.id,
    nom: 'Rabais 100%',
    etat: 'bon',
    description: null,
  });
  await creerMateriel(base.base.dataSource, {
    proprietaireId: alex.id,
    nom: 'Rabais 200%',
    etat: 'bon',
    description: null,
  });
  await creerMateriel(base.base.dataSource, {
    proprietaireId: camille.id,
    nom: 'Objet isolé',
    etat: 'use',
    description: null,
  });

  return { camille, alex, outillage, cuisine, jardin };
}

function noms(reponse: { body: { donnees: { elements: { nom: string }[] } } }) {
  return reponse.body.donnees.elements.map((materiel) => materiel.nom);
}

describe('B11 — recherche, filtres, pagination et statistiques', () => {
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

  it('cherche dans le nom sans tenir compte de la casse', async () => {
    await preparerCatalogue(contexte);

    const reponse = await request(contexte.app.getHttpServer()).get(
      '/materiels?q=PERCUSSION',
    );

    expect(reponse.status).toBe(200);
    expect(noms(reponse)).toEqual(['Perceuse à percussion']);
    expect(reponse.body.donnees.pagination.total).toBe(1);
  });

  it('cherche aussi dans la description', async () => {
    await preparerCatalogue(contexte);

    const reponse = await request(contexte.app.getHttpServer()).get(
      '/materiels?q=forets',
    );

    expect(reponse.status).toBe(200);
    expect(noms(reponse)).toEqual(['Perceuse à percussion']);
  });

  it('traite un pourcentage saisi comme un caractère littéral', async () => {
    await preparerCatalogue(contexte);

    const reponse = await request(contexte.app.getHttpServer()).get(
      '/materiels?q=100%25',
    );

    expect(reponse.status).toBe(200);
    expect(noms(reponse)).toEqual(['Rabais 100%']);
  });

  it('filtre par état et exclut les fiches masquées', async () => {
    await preparerCatalogue(contexte);

    const reponse = await request(contexte.app.getHttpServer()).get(
      '/materiels?etat=neuf',
    );

    expect(reponse.status).toBe(200);
    expect(noms(reponse)).toEqual(['Machine à raclette']);
    expect(reponse.body.donnees.pagination.total).toBe(1);
  });

  it('filtre par catégorie sans perdre les autres catégories de la fiche', async () => {
    await preparerCatalogue(contexte);

    const reponse = await request(contexte.app.getHttpServer()).get(
      '/materiels?categorie=jardin',
    );

    expect(reponse.status).toBe(200);
    expect(noms(reponse)).toEqual(['Échelle pliante']);
    expect(reponse.body.donnees.elements[0].categories).toEqual([
      { id: expect.any(Number), nom: 'Jardin', slug: 'jardin' },
      { id: expect.any(Number), nom: 'Outillage', slug: 'outillage' },
    ]);
  });

  it('combine recherche, état et catégorie', async () => {
    await preparerCatalogue(contexte);

    const reponse = await request(contexte.app.getHttpServer()).get(
      '/materiels?q=raclette&etat=neuf&categorie=cuisine',
    );

    expect(reponse.status).toBe(200);
    expect(noms(reponse)).toEqual(['Machine à raclette']);
  });

  it('trie par nom avec un ordre stable', async () => {
    const proprietaire = await creerUtilisateur(contexte.base.dataSource, {
      email: 'tri@exemple.test',
    });

    for (const nom of ['Scie', 'Perceuse', 'Machine']) {
      await creerMateriel(contexte.base.dataSource, {
        proprietaireId: proprietaire.id,
        nom,
      });
    }

    const reponse = await request(contexte.app.getHttpServer()).get(
      '/materiels?tri=nom',
    );

    expect(reponse.status).toBe(200);
    expect(noms(reponse)).toEqual(['Machine', 'Perceuse', 'Scie']);
  });

  it('pagine après avoir appliqué les filtres', async () => {
    await preparerCatalogue(contexte);

    const reponse = await request(contexte.app.getHttpServer()).get(
      '/materiels?etat=bon&taille=2&page=2',
    );

    expect(reponse.status).toBe(200);
    expect(reponse.body.donnees.elements).toHaveLength(2);
    expect(reponse.body.donnees.pagination).toEqual({
      page: 2,
      taille: 2,
      total: 5,
      nombre_pages: 3,
    });
  });

  it('refuse un état, un tri ou une recherche invalides', async () => {
    for (const requete of [
      '/materiels?etat=casse',
      '/materiels?tri=prix',
      '/materiels?q=a',
    ]) {
      const reponse = await request(contexte.app.getHttpServer()).get(requete);

      expect(reponse.status).toBe(400);
      expect(reponse.headers['content-type']).toContain(
        'application/problem+json',
      );
    }
  });

  it('renvoie les statistiques du catalogue visible', async () => {
    await preparerCatalogue(contexte);

    const reponse = await request(contexte.app.getHttpServer()).get(
      '/statistiques/materiels',
    );

    expect(reponse.status).toBe(200);
    expect(reponse.body.donnees).toMatchObject({
      total_visibles: 7,
      total_categories: 3,
      par_etat: [
        { etat: 'bon', total: 5 },
        { etat: 'neuf', total: 1 },
        { etat: 'use', total: 1 },
      ],
      par_categorie: [
        { nom: 'Cuisine', slug: 'cuisine', total: 1 },
        { nom: 'Jardin', slug: 'jardin', total: 1 },
        { nom: 'Outillage', slug: 'outillage', total: 3 },
      ],
      sans_categorie: 3,
    });
    expect(reponse.body.donnees.derniere_publication_le).toMatch(
      /^\d{4}-\d{2}-\d{2}T/,
    );
  });

  it('affiche une catégorie vide avec un total de zéro', async () => {
    await creerCategorie(contexte.base.dataSource, {
      nom: 'Loisir',
      slug: 'loisir',
    });

    const reponse = await request(contexte.app.getHttpServer()).get(
      '/statistiques/materiels',
    );

    expect(reponse.status).toBe(200);
    expect(reponse.body.donnees).toMatchObject({
      total_visibles: 0,
      total_categories: 1,
      par_etat: [],
      par_categorie: [
        { nom: 'Loisir', slug: 'loisir', total: 0 },
      ],
      sans_categorie: 0,
      derniere_publication_le: null,
    });
  });

  it('justifie chaque index par un plan EXPLAIN', async () => {
    const proprietaire = await creerUtilisateur(contexte.base.dataSource, {
      email: 'explain@exemple.test',
    });

    await creerMateriel(contexte.base.dataSource, {
      proprietaireId: proprietaire.id,
      nom: 'Perceuse à percussion',
      etat: 'bon',
      description: 'Avec sa boîte et ses forets.',
    });

    // Beaucoup de lignes pour que le planificateur ait de vraies statistiques.
    await contexte.base.dataSource.query(
      `INSERT INTO materiel (proprietaire_id, nom, etat, description, cree_le)
       SELECT $1,
              'Materiel ' || g,
              (ARRAY['neuf', 'bon', 'use'])[1 + (g % 3)],
              'Description ' || g,
              now() - (g || ' minutes')::interval
         FROM generate_series(1, 20000) AS g`,
      [proprietaire.id],
    );
    await contexte.base.dataSource.query('VACUUM (ANALYZE) materiel');

    const plans = await expliquer(contexte.base.dataSource, [
      `SELECT id FROM materiel
        WHERE masque_le IS NULL
        ORDER BY cree_le DESC, id DESC
        LIMIT 10`,
      `SELECT id FROM materiel
        WHERE masque_le IS NULL AND etat = 'bon'
        ORDER BY cree_le DESC, id DESC
        LIMIT 10`,
      `SELECT id FROM materiel
        WHERE masque_le IS NULL
          AND (lower(nom) LIKE '%percussion%' ESCAPE '\\'
               OR lower(description) LIKE '%percussion%' ESCAPE '\\')`,
      `SELECT m.id
         FROM materiel m
         JOIN materiel_categorie mc ON mc.materiel_id = m.id
         JOIN categorie c ON c.id = mc.categorie_id
        WHERE m.masque_le IS NULL AND c.slug = 'outillage'`,
    ]);

    expect(plans[0]).toContain('materiel_visible_cree_id_idx');
    expect(plans[1]).toContain('materiel_visible_etat_cree_idx');
    expect(plans[2]).toMatch(/materiel_(nom|description)_recherche_trgm_idx/);
    expect(plans[3]).toContain('materiel_categorie_categorie_id_idx');
  });
});

// `SET LOCAL` ne dure que la transaction. On garde une seule connexion pour
// forcer l'usage des index et lire les plans dans le même contexte.
async function expliquer(
  dataSource: DataSource,
  requetes: string[],
): Promise<string[]> {
  const runner = dataSource.createQueryRunner();
  await runner.connect();

  try {
    await runner.query('BEGIN');
    await runner.query('SET LOCAL enable_seqscan = off');
    const plans: string[] = [];

    for (const requete of requetes) {
      const lignes = await runner.query(
        `EXPLAIN (FORMAT JSON) ${requete}`,
      );
      plans.push(JSON.stringify(lignes));
    }

    await runner.query('ROLLBACK');

    return plans;
  } finally {
    await runner.release();
  }
}
