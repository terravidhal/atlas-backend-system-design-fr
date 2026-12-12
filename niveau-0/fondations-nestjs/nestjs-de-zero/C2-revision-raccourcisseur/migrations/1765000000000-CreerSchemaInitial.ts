import type { MigrationInterface, QueryRunner } from 'typeorm';

// Première migration : le cœur du raccourcisseur. Trois tables :
// - `utilisateur` : les comptes, avec un rôle et un statut ;
// - `lien` : le code court, l'URL d'origine, l'expiration et la suppression ;
// - `clic` : une ligne par redirection réussie.
//
// Une migration est du SQL versionné. Elle doit pouvoir être annulée par `down`
// sans laisser la base dans un état inconnu.
export class CreerSchemaInitial1765000000000 implements MigrationInterface {
  name = 'CreerSchemaInitial1765000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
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
      CREATE TABLE lien (
        id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        proprietaire_id BIGINT NOT NULL REFERENCES utilisateur (id),
        code            VARCHAR(12) NOT NULL,
        url_originale   TEXT NOT NULL,
        expire_le       TIMESTAMPTZ,
        supprime_le     TIMESTAMPTZ,
        cree_le         TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT lien_code_cle UNIQUE (code),
        CONSTRAINT lien_code_format CHECK (code ~ '^[0-9a-z]{4,12}$'),
        CONSTRAINT lien_code_reserve CHECK (
          code NOT IN (
            'api', 'docs', 'etiquettes', 'liens',
            'sante', 'sessions', 'statistiques', 'utilisateurs'
          )
        ),
        CONSTRAINT lien_url_longueur CHECK (
          char_length(url_originale) BETWEEN 1 AND 2048
        ),
        CONSTRAINT lien_url_scheme CHECK (url_originale ~* '^https?://'),
        CONSTRAINT lien_url_sans_identifiants CHECK (
          url_originale !~* '^[a-z]+://[^/?#]*@'
        ),
        CONSTRAINT lien_expire_apres_creation CHECK (
          expire_le IS NULL OR expire_le > cree_le
        )
      )
    `);

    await queryRunner.query(`
      CREATE TABLE clic (
        id        BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        lien_id   UUID NOT NULL REFERENCES lien (id) ON DELETE CASCADE,
        clique_le TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);

    await queryRunner.query(
      'CREATE INDEX lien_liste_idx ON lien (cree_le DESC, id DESC)',
    );
    await queryRunner.query(
      'CREATE INDEX lien_proprietaire_id_idx ON lien (proprietaire_id)',
    );
    await queryRunner.query(
      'CREATE INDEX clic_lien_date_idx ON clic (lien_id, clique_le DESC)',
    );
    await queryRunner.query(
      'CREATE INDEX clic_purge_idx ON clic (clique_le)',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS clic');
    await queryRunner.query('DROP TABLE IF EXISTS lien');
    await queryRunner.query('DROP TABLE IF EXISTS utilisateur');
  }
}
