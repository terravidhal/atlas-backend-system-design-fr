import type { MigrationInterface, QueryRunner } from 'typeorm';

// Septième migration : les index de B11.
//
// Aucun index n'est ajouté « au cas où ». Chacun répond à une requête précise
// du catalogue, et le guide montre un plan EXPLAIN qui l'utilise.
export class AjouterIndexRechercheEtStatistiques1764850600000
  implements MigrationInterface
{
  name = 'AjouterIndexRechercheEtStatistiques1764850600000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // pg_trgm fournit l'opérateur GIN qui accélère `LIKE '%mot%'`. Sans lui,
    // PostgreSQL doit lire toute la table pour une recherche non ancrée.
    await queryRunner.query('CREATE EXTENSION IF NOT EXISTS pg_trgm');

    // L'ancien index partiel ne couvrait que `cree_le`. Le nouvel index
    // composite le remplace : on évite de maintenir deux index pour le même
    // usage.
    await queryRunner.query('DROP INDEX IF EXISTS materiel_visible_idx');

    // Catalogue trié du plus récent au plus ancien. L'ancien index
    // `materiel_visible_idx` ne portait que `cree_le` ; celui-ci ajoute `id`
    // pour rendre l'ordre total et stable.
    await queryRunner.query(`
      CREATE INDEX materiel_visible_cree_id_idx
        ON materiel (cree_le DESC, id DESC)
        WHERE masque_le IS NULL
    `);

    // Filtre par état, puis même ordre que le catalogue. Les deux colonnes de
    // tri suivent la colonne d'égalité : l'index sert le filtre et évite un
    // tri supplémentaire.
    await queryRunner.query(`
      CREATE INDEX materiel_visible_etat_cree_idx
        ON materiel (etat, cree_le DESC, id DESC)
        WHERE masque_le IS NULL
    `);

    // Recherche sur le nom. `lower(...)` rend l'index utilisable par la requête
    // qui compare `lower(nom)` ; `gin_trgm_ops` gère les motifs `%...%`.
    await queryRunner.query(`
      CREATE INDEX materiel_nom_recherche_trgm_idx
        ON materiel USING gin (lower(nom) gin_trgm_ops)
        WHERE masque_le IS NULL
    `);

    // Même principe pour la description. Les fiches sans description ne sont
    // pas indexées : la condition `masque_le IS NULL` limite déjà la taille.
    await queryRunner.query(`
      CREATE INDEX materiel_description_recherche_trgm_idx
        ON materiel USING gin (lower(description) gin_trgm_ops)
        WHERE masque_le IS NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'DROP INDEX IF EXISTS materiel_description_recherche_trgm_idx',
    );
    await queryRunner.query(
      'DROP INDEX IF EXISTS materiel_nom_recherche_trgm_idx',
    );
    await queryRunner.query(
      'DROP INDEX IF EXISTS materiel_visible_etat_cree_idx',
    );
    await queryRunner.query(
      'DROP INDEX IF EXISTS materiel_visible_cree_id_idx',
    );
    // On rétablit l'index d'origine pour que `down` retrouve le schéma de B10.
    await queryRunner.query(
      'CREATE INDEX materiel_visible_idx ON materiel (cree_le) WHERE masque_le IS NULL',
    );
    await queryRunner.query('DROP EXTENSION IF EXISTS pg_trgm');
  }
}
