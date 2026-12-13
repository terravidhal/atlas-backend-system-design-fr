import type { MigrationInterface, QueryRunner } from 'typeorm';

// Sixième migration : les index de recherche et de liste.
//
// Aucun index n'est ajouté « au cas où ». Chacun répond à une requête précise
// de la liste des liens, et le guide montre un plan EXPLAIN qui l'utilise.
export class AjouterIndexRechercheEtStatistiques1765000500000
  implements MigrationInterface
{
  name = 'AjouterIndexRechercheEtStatistiques1765000500000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // pg_trgm fournit l'opérateur GIN qui accélère `LIKE '%mot%'`. Sans lui,
    // PostgreSQL doit lire toute la table pour une recherche non ancrée.
    await queryRunner.query('CREATE EXTENSION IF NOT EXISTS pg_trgm');

    // L'ancien index couvrait toutes les lignes. Le nouvel index partiel ne
    // couvre que les liens non supprimés : c'est le cas de la liste publique.
    await queryRunner.query('DROP INDEX IF EXISTS lien_liste_idx');

    await queryRunner.query(`
      CREATE INDEX lien_visible_cree_idx
        ON lien (cree_le DESC, id DESC)
        WHERE supprime_le IS NULL
    `);

    // Les liens supprimés restent consultables pour l'historique : un index
    // partiel dédié évite de parcourir tout le catalogue.
    await queryRunner.query(`
      CREATE INDEX lien_supprime_cree_idx
        ON lien (cree_le DESC, id DESC)
        WHERE supprime_le IS NOT NULL
    `);

    // Recherche sur le code. `lower(...)` rend l'index utilisable par la
    // requête qui compare `lower(code)` ; `gin_trgm_ops` gère `%...%`.
    await queryRunner.query(`
      CREATE INDEX lien_code_recherche_trgm_idx
        ON lien USING gin (lower(code) gin_trgm_ops)
        WHERE supprime_le IS NULL
    `);

    // Même principe pour l'URL d'origine.
    await queryRunner.query(`
      CREATE INDEX lien_url_recherche_trgm_idx
        ON lien USING gin (lower(url_originale) gin_trgm_ops)
        WHERE supprime_le IS NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'DROP INDEX IF EXISTS lien_url_recherche_trgm_idx',
    );
    await queryRunner.query(
      'DROP INDEX IF EXISTS lien_code_recherche_trgm_idx',
    );
    await queryRunner.query('DROP INDEX IF EXISTS lien_supprime_cree_idx');
    await queryRunner.query('DROP INDEX IF EXISTS lien_visible_cree_idx');
    // On rétablit l'index d'origine pour que `down` retrouve le schéma de 0001.
    await queryRunner.query(
      'CREATE INDEX lien_liste_idx ON lien (cree_le DESC, id DESC)',
    );
    await queryRunner.query('DROP EXTENSION IF EXISTS pg_trgm');
  }
}
