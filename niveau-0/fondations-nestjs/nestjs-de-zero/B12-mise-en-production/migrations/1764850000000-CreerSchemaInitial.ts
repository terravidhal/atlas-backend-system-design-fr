import type { MigrationInterface, QueryRunner } from 'typeorm';

// Première migration : créer les trois tables du cœur métier avec leurs clés,
// leurs contraintes et leurs valeurs par défaut.
//
// Une migration est du SQL versionné. Elle doit pouvoir être annulée par `down`
// sans laisser la base dans un état inconnu.
export class CreerSchemaInitial1764850000000 implements MigrationInterface {
  name = 'CreerSchemaInitial1764850000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // btree_gist permet de combiner une égalité (materiel_id) et un
    // chevauchement de dates dans une même contrainte d'exclusion (migration 2).
    await queryRunner.query('CREATE EXTENSION IF NOT EXISTS btree_gist');

    await queryRunner.query(`
      CREATE TABLE utilisateur (
        id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        email             TEXT NOT NULL,
        nom               TEXT NOT NULL CHECK (length(trim(nom)) > 0),
        mot_de_passe_hash TEXT NOT NULL,
        role              TEXT NOT NULL DEFAULT 'membre'
                          CHECK (role IN ('membre', 'moderateur', 'admin')),
        statut            TEXT NOT NULL DEFAULT 'actif'
                          CHECK (statut IN ('actif', 'suspendu')),
        cree_le           TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT utilisateur_email_cle UNIQUE (email)
      )
    `);

    await queryRunner.query(`
      CREATE TABLE materiel (
        id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        proprietaire_id BIGINT NOT NULL REFERENCES utilisateur (id),
        nom             TEXT NOT NULL CHECK (length(trim(nom)) > 0),
        etat            TEXT NOT NULL CHECK (etat IN ('neuf', 'bon', 'use')),
        description     TEXT,
        masque_le       TIMESTAMPTZ,
        cree_le         TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);

    await queryRunner.query(`
      CREATE TABLE emprunt (
        id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        materiel_id     BIGINT NOT NULL REFERENCES materiel (id),
        emprunteur_id   BIGINT NOT NULL REFERENCES utilisateur (id),
        debut_le        DATE NOT NULL,
        retour_prevu_le DATE NOT NULL,
        retourne_le     DATE,
        statut          TEXT NOT NULL DEFAULT 'en_attente'
                        CHECK (statut IN (
                          'en_attente', 'accepte', 'refuse',
                          'annule', 'en_cours', 'termine', 'litige'
                        )),
        cree_le         TIMESTAMPTZ NOT NULL DEFAULT now(),
        CHECK (retour_prevu_le > debut_le)
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS emprunt');
    await queryRunner.query('DROP TABLE IF EXISTS materiel');
    await queryRunner.query('DROP TABLE IF EXISTS utilisateur');
    await queryRunner.query('DROP EXTENSION IF EXISTS btree_gist');
  }
}
