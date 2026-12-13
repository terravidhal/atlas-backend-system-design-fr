import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { DataSource } from 'typeorm';
import {
  creerClic,
  creerEtiquette,
  creerLien,
  creerUtilisateur,
} from './support/fabriques.js';
import {
  demarrerIntegration,
  nettoyerBase,
  type ContexteIntegration,
} from './support/contexte.js';

interface Decor {
  camille: { id: string };
  alex: { id: string };
  docs: { id: string };
}

const JOUR = 24 * 60 * 60 * 1000;
const MAINTENANT = new Date('2026-12-07T12:00:00Z');

function ilYA(jours: number): Date {
  return new Date(MAINTENANT.getTime() - jours * JOUR);
}

// Décor commun : deux propriétaires, quatre étiquettes (dont une vide), cinq
// liens actifs, un expiré et un supprimé. Les codes et les URL couvrent la
// recherche, les jokers SQL et les différents tris.
async function preparerDecor(
  contexte: ContexteIntegration,
): Promise<Decor> {
  const base = contexte.base.dataSource;
  const camille = await creerUtilisateur(base, {
    email: 'camille@exemple.test',
    nom: 'Camille',
  });
  const alex = await creerUtilisateur(base, {
    email: 'alex@exemple.test',
    nom: 'Alex',
  });

  const equipe = await creerEtiquette(base, {
    nom: 'equipe',
    slug: 'equipe',
  });
  const documentation = await creerEtiquette(base, {
    nom: 'documentation',
    slug: 'documentation',
  });
  const produit = await creerEtiquette(base, {
    nom: 'produit',
    slug: 'produit',
  });
  await creerEtiquette(base, { nom: 'vide', slug: 'vide' });

  const docs = await creerLien(base, {
    proprietaireId: camille.id,
    code: 'doc00001',
    urlOriginale: 'https://docs.example.com/nest',
    creeLe: ilYA(3),
    etiquettes: [documentation, equipe],
  });

  await creerLien(base, {
    proprietaireId: camille.id,
    code: 'guide001',
    urlOriginale: 'https://www.rfc-editor.org/rfc/rfc9457.html',
    creeLe: ilYA(2),
    etiquettes: [documentation],
  });

  const produit1 = await creerLien(base, {
    proprietaireId: alex.id,
    code: 'produit1',
    urlOriginale: 'https://example.com/100%-produit',
    creeLe: ilYA(1),
    etiquettes: [produit],
  });

  await creerLien(base, {
    proprietaireId: alex.id,
    code: 'expire01',
    urlOriginale: 'https://example.com/ancien',
    expireLe: ilYA(1),
    creeLe: ilYA(6),
    etiquettes: [produit],
  });

  await creerLien(base, {
    proprietaireId: camille.id,
    code: 'supprime1',
    urlOriginale: 'https://example.com/supprime',
    supprimeLe: ilYA(1),
    creeLe: ilYA(7),
    etiquettes: [equipe],
  });

  await creerLien(base, {
    proprietaireId: alex.id,
    code: 'rabais100',
    urlOriginale: 'https://example.com/100%',
    creeLe: ilYA(5),
  });

  await creerLien(base, {
    proprietaireId: alex.id,
    code: 'rabais200',
    urlOriginale: 'https://example.com/200%',
    creeLe: ilYA(4),
  });

  // Clics : deux récents sur docs, un ancien sur docs, un récent sur produit1
  // et un récent sur le lien expiré.
  await creerClic(base, { lienId: docs.id });
  await creerClic(base, { lienId: docs.id });
  await creerClic(base, { lienId: docs.id, cliqueLe: ilYA(30) });
  await creerClic(base, { lienId: produit1.id });
  await creerClic(base, {
    lienId: (
      await creerLien(base, {
        proprietaireId: alex.id,
        code: 'expire02',
        urlOriginale: 'https://example.com/ancien-2',
        expireLe: ilYA(2),
        creeLe: ilYA(8),
      })
    ).id,
  });

  return { camille, alex, docs };
}

function codes(reponse: {
  body: { donnees: { elements: { code: string }[] } };
}): string[] {
  return reponse.body.donnees.elements.map((lien) => lien.code);
}

describe('C2 — recherche, filtres, tri, pagination et statistiques', () => {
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

  it('cherche dans le code et l’URL sans tenir compte de la casse', async () => {
    await preparerDecor(contexte);

    const parCode = await request(contexte.app.getHttpServer()).get(
      '/liens?q=DOC00001',
    );
    expect(parCode.status).toBe(200);
    expect(codes(parCode)).toEqual(['doc00001']);

    const parUrl = await request(contexte.app.getHttpServer()).get(
      '/liens?q=docs.example',
    );
    expect(codes(parUrl)).toEqual(['doc00001']);
  });

  it('traite un pourcentage saisi comme un caractère littéral', async () => {
    await preparerDecor(contexte);

    const reponse = await request(contexte.app.getHttpServer()).get(
      '/liens?q=100%25',
    );

    expect(reponse.status).toBe(200);
    expect(codes(reponse)).toEqual(
      expect.arrayContaining(['produit1', 'rabais100']),
    );
    expect(codes(reponse)).not.toContain('rabais200');
  });

  it('filtre par statut', async () => {
    await preparerDecor(contexte);

    const expires = await request(contexte.app.getHttpServer()).get(
      '/liens?statut=expire',
    );
    expect(codes(expires)).toEqual(
      expect.arrayContaining(['expire01', 'expire02']),
    );

    const supprimes = await request(contexte.app.getHttpServer()).get(
      '/liens?statut=supprime',
    );
    expect(codes(supprimes)).toEqual(['supprime1']);
  });

  it('filtre par étiquette sans perdre les autres étiquettes du lien', async () => {
    await preparerDecor(contexte);

    const reponse = await request(contexte.app.getHttpServer()).get(
      '/liens?etiquette=documentation',
    );

    expect(codes(reponse)).toEqual(
      expect.arrayContaining(['doc00001', 'guide001']),
    );

    const docs = reponse.body.donnees.elements.find(
      (lien: { code: string }) => lien.code === 'doc00001',
    );
    expect(docs.etiquettes).toEqual([
      { id: expect.any(Number), nom: 'documentation', slug: 'documentation' },
      { id: expect.any(Number), nom: 'equipe', slug: 'equipe' },
    ]);
  });

  it('combine recherche, statut et étiquette', async () => {
    await preparerDecor(contexte);

    const reponse = await request(contexte.app.getHttpServer()).get(
      '/liens?q=example&statut=actif&etiquette=produit',
    );

    expect(codes(reponse)).toEqual(['produit1']);
  });

  it('trie par code, du plus ancien au plus récent', async () => {
    await preparerDecor(contexte);

    const parCode = await request(contexte.app.getHttpServer()).get(
      '/liens?tri=code',
    );
    expect(codes(parCode)).toEqual([
      'doc00001',
      'guide001',
      'produit1',
      'rabais100',
      'rabais200',
    ]);

    const anciens = await request(contexte.app.getHttpServer()).get(
      '/liens?tri=ancien',
    );
    expect(codes(anciens)).toEqual([
      'rabais100',
      'rabais200',
      'doc00001',
      'guide001',
      'produit1',
    ]);

    const recents = await request(contexte.app.getHttpServer()).get(
      '/liens?tri=recent',
    );
    expect(codes(recents)).toEqual([
      'produit1',
      'guide001',
      'doc00001',
      'rabais200',
      'rabais100',
    ]);
  });

  it('pagine après avoir appliqué les filtres', async () => {
    await preparerDecor(contexte);

    const reponse = await request(contexte.app.getHttpServer()).get(
      '/liens?taille=2&page=3',
    );

    expect(reponse.status).toBe(200);
    expect(reponse.body.donnees.elements).toHaveLength(1);
    expect(reponse.body.donnees.pagination).toEqual({
      page: 3,
      taille: 2,
      total: 5,
      nombre_pages: 3,
    });
    expect(codes(reponse)).toEqual(['rabais100']);
  });

  it('refuse un statut, un tri ou une recherche invalides', async () => {
    for (const requete of [
      '/liens?statut=inconnu',
      '/liens?tri=prix',
      '/liens?q=a',
    ]) {
      const reponse = await request(contexte.app.getHttpServer()).get(requete);

      expect(reponse.status).toBe(400);
      expect(reponse.headers['content-type']).toContain(
        'application/problem+json',
      );
    }
  });

  it('renvoie les statistiques exactes du catalogue', async () => {
    await preparerDecor(contexte);

    const reponse = await request(contexte.app.getHttpServer()).get(
      '/statistiques/liens',
    );

    expect(reponse.status).toBe(200);
    expect(reponse.body.donnees).toMatchObject({
      total_liens: 8,
      total_liens_actifs: 5,
      total_clics: 5,
      total_etiquettes: 4,
      clics_derniers_7_jours: 4,
    });
    expect(reponse.body.donnees.par_etiquette).toEqual([
      {
        id: expect.any(Number),
        nom: 'documentation',
        slug: 'documentation',
        total_liens: 2,
      },
      {
        id: expect.any(Number),
        nom: 'equipe',
        slug: 'equipe',
        total_liens: 1,
      },
      {
        id: expect.any(Number),
        nom: 'produit',
        slug: 'produit',
        total_liens: 1,
      },
      {
        id: expect.any(Number),
        nom: 'vide',
        slug: 'vide',
        total_liens: 0,
      },
    ]);
  });

  it('justifie chaque index par un plan EXPLAIN', async () => {
    const decor = await preparerDecor(contexte);

    // Beaucoup de lignes pour que le planificateur ait de vraies statistiques.
    await contexte.base.dataSource.query(
      `INSERT INTO lien (proprietaire_id, code, url_originale, cree_le)
       SELECT $1,
              'auto' || lpad(g::text, 6, '0'),
              'https://example.com/' || g,
              now() - (g || ' minutes')::interval
         FROM generate_series(1, 20000) AS g`,
      [decor.camille.id],
    );
    await contexte.base.dataSource.query('VACUUM (ANALYZE) lien');

    const plans = await expliquer(contexte.base.dataSource, [
      `SELECT id FROM lien
        WHERE supprime_le IS NULL
        ORDER BY cree_le DESC, id DESC
        LIMIT 10`,
      `SELECT id FROM lien
        WHERE supprime_le IS NULL
          AND (lower(code) LIKE '%auto019999%' ESCAPE '\\'
               OR lower(url_originale) LIKE '%auto019999%' ESCAPE '\\')`,
      `SELECT l.id
         FROM lien l
         JOIN lien_etiquette le ON le.lien_id = l.id
         JOIN etiquette e ON e.id = le.etiquette_id
        WHERE l.supprime_le IS NULL AND e.slug = 'documentation'`,
    ]);

    expect(plans[0]).toContain('lien_visible_cree_idx');
    expect(plans[1]).toMatch(
      /lien_(code|url)_recherche_trgm_idx/,
    );
    expect(plans[2]).toContain('lien_etiquette_etiquette_id_idx');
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
      const lignes = await runner.query(`EXPLAIN (FORMAT JSON) ${requete}`);
      plans.push(JSON.stringify(lignes));
    }

    await runner.query('ROLLBACK');

    return plans;
  } finally {
    await runner.release();
  }
}
