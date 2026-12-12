import type { MigrationInterface, QueryRunner } from 'typeorm';

// Deuxième migration : ajouter la règle qui empêche le double prêt,
// puis les index qui servent les requêtes prévues.
//
// On découpe volontairement en deux migrations : la première crée le schéma,
// la seconde ajoute une règle métier coûteuse à comprendre. L'élève peut
// annuler la seconde sans perdre les tables.
export class AjouterContraintesEtIndex1764850100000
  implements MigrationInterface
{
  name = 'AjouterContraintesEtIndex1764850100000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE emprunt
        ADD CONSTRAINT pas_de_chevauchement
        EXCLUDE USING gist (
          materiel_id WITH =,
          daterange(debut_le, retour_prevu_le, '[]') WITH &&
        )
        WHERE (statut IN ('en_attente', 'accepte', 'en_cours'))
    `);

    await queryRunner.query(
      'CREATE INDEX materiel_proprietaire_id_idx ON materiel (proprietaire_id)',
    );
    await queryRunner.query(
      'CREATE INDEX materiel_cree_le_idx ON materiel (cree_le)',
    );
    await queryRunner.query(
      'CREATE INDEX materiel_visible_idx ON materiel (cree_le) WHERE masque_le IS NULL',
    );
    await queryRunner.query(
      'CREATE INDEX emprunt_emprunteur_id_idx ON emprunt (emprunteur_id)',
    );
    await queryRunner.query(
      'CREATE INDEX emprunt_materiel_id_idx ON emprunt (materiel_id)',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP INDEX IF EXISTS emprunt_materiel_id_idx');
    await queryRunner.query('DROP INDEX IF EXISTS emprunt_emprunteur_id_idx');
    await queryRunner.query('DROP INDEX IF EXISTS materiel_visible_idx');
    await queryRunner.query('DROP INDEX IF EXISTS materiel_cree_le_idx');
    await queryRunner.query('DROP INDEX IF EXISTS materiel_proprietaire_id_idx');
    await queryRunner.query(
      'ALTER TABLE emprunt DROP CONSTRAINT IF EXISTS pas_de_chevauchement',
    );
  }
}
