import type { MigrationInterface, QueryRunner } from 'typeorm';

// Quatrième migration : ajouter le many-to-many des étiquettes.
//
// Les relations un-à-plusieurs (propriétaire d'un lien, clics d'un lien)
// réutilisent des clés étrangères déjà créées en 0001. Seul le
// plusieurs-à-plusieurs a besoin d'une nouvelle table : une étiquette et une
// table de liaison.
export class AjouterEtiquettesEtLiaisons1765000300000
  implements MigrationInterface
{
  name = 'AjouterEtiquettesEtLiaisons1765000300000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE etiquette (
        id      BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        nom     TEXT NOT NULL CHECK (length(trim(nom)) > 0),
        slug    TEXT NOT NULL CHECK (slug ~ '^[a-z0-9-]+$'),
        cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT etiquette_nom_cle UNIQUE (nom),
        CONSTRAINT etiquette_slug_cle UNIQUE (slug)
      )
    `);

    // La clé primaire composite empêche d'insérer deux fois le même couple.
    // `ON DELETE CASCADE` nettoie la liaison quand un lien ou une étiquette
    // est supprimé, sans supprimer l'autre côté.
    await queryRunner.query(`
      CREATE TABLE lien_etiquette (
        lien_id      UUID NOT NULL REFERENCES lien (id) ON DELETE CASCADE,
        etiquette_id BIGINT NOT NULL REFERENCES etiquette (id) ON DELETE CASCADE,
        PRIMARY KEY (lien_id, etiquette_id)
      )
    `);

    // La clé primaire commence par `lien_id`. Cet index sert le sens inverse :
    // « tous les liens d'une étiquette ».
    await queryRunner.query(
      'CREATE INDEX lien_etiquette_etiquette_id_idx ON lien_etiquette (etiquette_id)',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'DROP INDEX IF EXISTS lien_etiquette_etiquette_id_idx',
    );
    await queryRunner.query('DROP TABLE IF EXISTS lien_etiquette');
    await queryRunner.query('DROP TABLE IF EXISTS etiquette');
  }
}
