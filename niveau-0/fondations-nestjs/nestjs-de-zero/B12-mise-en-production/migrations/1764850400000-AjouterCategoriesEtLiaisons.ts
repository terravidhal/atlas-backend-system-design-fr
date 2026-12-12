import type { MigrationInterface, QueryRunner } from 'typeorm';

// Cinquième migration : ajouter le many-to-many du catalogue.
//
// Les relations un-à-plusieurs de B9 (propriétaire d'un matériel, emprunts
// d'un matériel, emprunts d'un utilisateur) réutilisent des clés étrangères
// déjà créées en B2. Seul le plusieurs-à-plusieurs a besoin d'une nouvelle
// table : une catégorie et une table de liaison.
export class AjouterCategoriesEtLiaisons1764850400000
  implements MigrationInterface
{
  name = 'AjouterCategoriesEtLiaisons1764850400000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE categorie (
        id      BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        nom     TEXT NOT NULL CHECK (length(trim(nom)) > 0),
        slug    TEXT NOT NULL CHECK (slug ~ '^[a-z0-9-]+$'),
        cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT categorie_nom_cle UNIQUE (nom),
        CONSTRAINT categorie_slug_cle UNIQUE (slug)
      )
    `);

    // La clé primaire composite empêche d'insérer deux fois le même couple.
    // `ON DELETE CASCADE` nettoie la liaison quand un matériel ou une
    // catégorie est supprimé, sans supprimer l'autre côté.
    await queryRunner.query(`
      CREATE TABLE materiel_categorie (
        materiel_id  BIGINT NOT NULL REFERENCES materiel (id) ON DELETE CASCADE,
        categorie_id BIGINT NOT NULL REFERENCES categorie (id) ON DELETE CASCADE,
        PRIMARY KEY (materiel_id, categorie_id)
      )
    `);

    // La clé primaire commence par `materiel_id`. Cet index sert le sens
    // inverse : « tous les matériels d'une catégorie ».
    await queryRunner.query(
      'CREATE INDEX materiel_categorie_categorie_id_idx ON materiel_categorie (categorie_id)',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'DROP INDEX IF EXISTS materiel_categorie_categorie_id_idx',
    );
    await queryRunner.query('DROP TABLE IF EXISTS materiel_categorie');
    await queryRunner.query('DROP TABLE IF EXISTS categorie');
  }
}
