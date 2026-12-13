import type { MigrationInterface, QueryRunner } from 'typeorm';

// Cinquième migration : passer à deux rôles clairs, `utilisateur` et `admin`.
//
// Le schéma initial autorisait `membre`, `moderateur` et `admin`. Ce chapitre
// n'a besoin que de deux niveaux : un compte ordinaire et un administrateur.
// On convertit les anciennes valeurs avant de remplacer la contrainte, sinon
// PostgreSQL refuserait la nouvelle règle à cause des lignes existantes.
export class AjouterRolesAdminEtUtilisateur1765000400000
  implements MigrationInterface
{
  name = 'AjouterRolesAdminEtUtilisateur1765000400000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE utilisateur DROP CONSTRAINT IF EXISTS utilisateur_role_check',
    );

    await queryRunner.query(`
      UPDATE utilisateur
         SET role = 'utilisateur'
       WHERE role IN ('membre', 'moderateur')
    `);

    await queryRunner.query(
      "ALTER TABLE utilisateur ALTER COLUMN role SET DEFAULT 'utilisateur'",
    );

    await queryRunner.query(`
      ALTER TABLE utilisateur
        ADD CONSTRAINT utilisateur_role_cle
        CHECK (role IN ('utilisateur', 'admin'))
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE utilisateur DROP CONSTRAINT IF EXISTS utilisateur_role_cle',
    );

    // On ne peut pas savoir si un `admin` était un ancien `moderateur`. On le
    // laisse `admin`, valeur déjà acceptée par l'ancienne contrainte.
    await queryRunner.query(`
      UPDATE utilisateur
         SET role = 'membre'
       WHERE role = 'utilisateur'
    `);

    await queryRunner.query(
      "ALTER TABLE utilisateur ALTER COLUMN role SET DEFAULT 'membre'",
    );

    await queryRunner.query(`
      ALTER TABLE utilisateur
        ADD CONSTRAINT utilisateur_role_check
        CHECK (role IN ('membre', 'moderateur', 'admin'))
    `);
  }
}
