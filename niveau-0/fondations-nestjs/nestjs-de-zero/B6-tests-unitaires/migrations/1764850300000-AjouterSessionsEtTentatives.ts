import type { MigrationInterface, QueryRunner } from 'typeorm';

// Quatrième migration : stocker les sessions serveur et les échecs de
// connexion.
//
// - `session_utilisateur` garde une empreinte du jeton, jamais le jeton en
//   clair. `ON DELETE CASCADE` supprime les sessions d'un compte effacé.
// - `tentative_connexion` ne stocke qu'une empreinte de l'email pour compter
//   les essais sur une fenêtre de temps.
export class AjouterSessionsEtTentatives1764850300000
  implements MigrationInterface
{
  name = 'AjouterSessionsEtTentatives1764850300000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE session_utilisateur (
        id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        utilisateur_id BIGINT NOT NULL
                       REFERENCES utilisateur (id) ON DELETE CASCADE,
        jeton_hash     TEXT NOT NULL,
        cree_le        TIMESTAMPTZ NOT NULL DEFAULT now(),
        expire_le      TIMESTAMPTZ NOT NULL,
        CONSTRAINT session_utilisateur_jeton_hash_cle UNIQUE (jeton_hash)
      )
    `);

    await queryRunner.query(
      'CREATE INDEX session_utilisateur_utilisateur_id_idx ON session_utilisateur (utilisateur_id)',
    );
    await queryRunner.query(
      'CREATE INDEX session_utilisateur_expire_le_idx ON session_utilisateur (expire_le)',
    );

    await queryRunner.query(`
      CREATE TABLE tentative_connexion (
        id        BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        cle_email TEXT NOT NULL,
        cree_le   TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);

    await queryRunner.query(
      'CREATE INDEX tentative_connexion_cle_email_cree_le_idx ON tentative_connexion (cle_email, cree_le)',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'DROP INDEX IF EXISTS tentative_connexion_cle_email_cree_le_idx',
    );
    await queryRunner.query('DROP TABLE IF EXISTS tentative_connexion');
    await queryRunner.query(
      'DROP INDEX IF EXISTS session_utilisateur_expire_le_idx',
    );
    await queryRunner.query(
      'DROP INDEX IF EXISTS session_utilisateur_utilisateur_id_idx',
    );
    await queryRunner.query('DROP TABLE IF EXISTS session_utilisateur');
  }
}
