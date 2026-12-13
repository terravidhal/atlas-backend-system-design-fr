import request from 'supertest';
import { DataSource, IsNull } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Categorie } from '../../src/base-de-donnees/entites/categorie.entity.js';
import { Materiel } from '../../src/base-de-donnees/entites/materiel.entity.js';
import { Utilisateur } from '../../src/base-de-donnees/entites/utilisateur.entity.js';
import { DepotMaterielTypeOrm } from '../../src/catalogue/infrastructure/depot-materiel.typeorm.js';
import { construireOptionsBase } from '../../src/config/database.config.js';
import { CompteurRequetes } from './support/compteur-requetes.js';
import {
  creerCategorie,
  creerEmprunt,
  creerMateriel,
  creerUtilisateur,
} from './support/fabriques.js';
import {
  demarrerIntegration,
  nettoyerBase,
  type ContexteIntegration,
} from './support/contexte.js';

describe('B9 — relations, chargement explicite et N+1', () => {
  let contexte: ContexteIntegration;
  let compteur: CompteurRequetes;
  let dataSource: DataSource;

  beforeAll(async () => {
    contexte = await demarrerIntegration();

    // Un second DataSource pointe vers la même base, mais avec un journal qui
    // compte les requêtes. L'application garde sa configuration normale.
    compteur = new CompteurRequetes();
    dataSource = new DataSource({
      ...construireOptionsBase({ url: contexte.base.url, logging: false }),
      logger: compteur,
      logging: ['query'],
    });
    await dataSource.initialize();
  }, 120000);

  beforeEach(async () => {
    await nettoyerBase(contexte.base);
    compteur.reinitialiser();
  });

  afterAll(async () => {
    if (dataSource) {
      await dataSource.destroy();
    }
    if (contexte) {
      await contexte.fermer();
    }
  }, 120000);

  async function preparerCatalogue(nombre: number): Promise<void> {
    const outillage = await creerCategorie(contexte.base.dataSource, {
      nom: 'Outillage',
      slug: 'outillage',
    });
    const cuisine = await creerCategorie(contexte.base.dataSource, {
      nom: 'Cuisine',
      slug: 'cuisine',
    });

    for (let index = 0; index < nombre; index += 1) {
      const proprietaire = await creerUtilisateur(contexte.base.dataSource, {
        email: `proprietaire-${index}@exemple.test`,
        nom: `Propriétaire ${index}`,
      });

      await creerMateriel(contexte.base.dataSource, {
        proprietaireId: proprietaire.id,
        nom: `Matériel ${index}`,
        categories:
          index % 2 === 0 ? [outillage] : [outillage, cuisine],
      });
    }
  }

  // Version naïve : pour chaque matériel, le propriétaire puis les
  // catégories sont chargés séparément. Le nombre de requêtes grandit avec le
  // nombre de matériels : c'est le N+1 que B9 corrige.
  async function chargerEnNaif(source: DataSource): Promise<void> {
    const materiels = source.getRepository(Materiel);
    const utilisateurs = source.getRepository(Utilisateur);
    const lignes = await materiels.find({ where: { masqueLe: IsNull() } });

    for (const ligne of lignes) {
      await utilisateurs.findOneBy({ id: ligne.proprietaireId });
      await materiels.findOne({
        where: { id: ligne.id },
        relations: { categories: true },
      });
    }
  }

  it('ne charge une relation que si on la demande', async () => {
    await preparerCatalogue(1);
    const depot = contexte.base.dataSource.getRepository(Materiel);

    const sansRelations = await depot.findOneByOrFail({ nom: 'Matériel 0' });
    expect(sansRelations.proprietaire).toBeUndefined();
    expect(sansRelations.categories).toBeUndefined();

    const avecRelations = await depot.findOneOrFail({
      where: { id: sansRelations.id },
      relations: { proprietaire: true, categories: true },
    });
    expect(avecRelations.proprietaire.nom).toBe('Propriétaire 0');
    expect(avecRelations.categories.map((categorie) => categorie.slug)).toEqual(
      ['outillage'],
    );
  });

  it('charge un un-à-plusieurs dans les deux sens', async () => {
    const proprietaire = await creerUtilisateur(contexte.base.dataSource, {
      email: 'proprietaire-relations@exemple.test',
      nom: 'Camille',
    });
    const emprunteur = await creerUtilisateur(contexte.base.dataSource, {
      email: 'emprunteur-relations@exemple.test',
      nom: 'Alex',
    });
    const perceuse = await creerMateriel(contexte.base.dataSource, {
      proprietaireId: proprietaire.id,
      nom: 'Perceuse',
    });

    await creerEmprunt(contexte.base.dataSource, {
      materielId: perceuse.id,
      emprunteurId: emprunteur.id,
    });

    const utilisateurs = contexte.base.dataSource.getRepository(Utilisateur);

    const proprietaireCharge = await utilisateurs.findOneOrFail({
      where: { id: proprietaire.id },
      relations: { materiels: true, emprunts: true },
    });
    expect(proprietaireCharge.materiels.map((materiel) => materiel.nom)).toEqual(
      ['Perceuse'],
    );
    expect(proprietaireCharge.emprunts).toEqual([]);

    const emprunteurCharge = await utilisateurs.findOneOrFail({
      where: { id: emprunteur.id },
      relations: { materiels: true, emprunts: true },
    });
    expect(emprunteurCharge.materiels).toEqual([]);
    expect(emprunteurCharge.emprunts).toHaveLength(1);

    const materiel = contexte.base.dataSource.getRepository(Materiel);
    const materielCharge = await materiel.findOneOrFail({
      where: { id: perceuse.id },
      relations: { emprunts: true },
    });
    expect(materielCharge.emprunts).toHaveLength(1);
  });

  it('charge un plusieurs-à-plusieurs et filtre par catégorie', async () => {
    await preparerCatalogue(4);
    const categories = contexte.base.dataSource.getRepository(Categorie);
    const outillage = await categories.findOneByOrFail({ slug: 'outillage' });
    const cuisine = await categories.findOneByOrFail({ slug: 'cuisine' });

    const [liaison] = await contexte.base.dataSource.query<{ nombre: number }[]>(
      'SELECT count(*)::int AS nombre FROM materiel_categorie',
    );
    // Quatre matériels : deux avec une catégorie, deux avec deux catégories.
    expect(liaison?.nombre).toBe(6);

    const outillageCharge = await categories.findOneOrFail({
      where: { id: outillage.id },
      relations: { materiels: true },
    });
    expect(outillageCharge.materiels).toHaveLength(4);

    const cuisineCharge = await categories.findOneOrFail({
      where: { id: cuisine.id },
      relations: { materiels: true },
    });
    expect(cuisineCharge.materiels).toHaveLength(2);

    const reponse = await request(contexte.app.getHttpServer()).get(
      '/materiels?categorie=cuisine',
    );

    expect(reponse.status).toBe(200);
    expect(reponse.body.donnees.pagination).toEqual({
      page: 1,
      taille: 10,
      total: 2,
      nombre_pages: 1,
    });
    const elements = reponse.body.donnees.elements as {
      nom: string;
      categories: { slug: string }[];
    }[];

    // Le filtre choisit les matériels, mais la réponse garde toutes leurs
    // catégories : les deux matériels concernés ont outillage et cuisine.
    for (const materiel of elements) {
      expect(
        materiel.categories.map((categorie) => categorie.slug).sort(),
      ).toEqual(['cuisine', 'outillage']);
    }
  });

  it('montre le N+1 et prouve que la correction reste constante', async () => {
    // Trois matériels : 1 requête de liste + 3 requêtes par matériel = 10.
    // TypeORM ajoute une requête pour la relation many-to-many, ce qui rend
    // le coût linéaire encore plus visible.
    await preparerCatalogue(3);
    compteur.reinitialiser();
    await chargerEnNaif(dataSource);
    expect(compteur.nombre).toBe(10);

    compteur.reinitialiser();
    const depot = new DepotMaterielTypeOrm(
      dataSource.getRepository(Materiel),
    );
    const page = await depot.listerVisibles({
      page: 1,
      taille: 50,
      tri: 'recent',
    });
    expect(page.elements).toHaveLength(3);
    // Une requête de comptage + une requête de page, quel que soit le nombre
    // de matériels.
    expect(compteur.nombre).toBe(2);

    // Six matériels : le naïf passe à 1 + 3 × 6 = 19, la correction reste à 2.
    await nettoyerBase(contexte.base);
    await preparerCatalogue(6);
    compteur.reinitialiser();
    await chargerEnNaif(dataSource);
    expect(compteur.nombre).toBe(19);

    compteur.reinitialiser();
    const pageSix = await depot.listerVisibles({
      page: 1,
      taille: 50,
      tri: 'recent',
    });
    expect(pageSix.elements).toHaveLength(6);
    expect(compteur.nombre).toBe(2);
  });
});
