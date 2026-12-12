import type { MigrationInterface, QueryRunner } from 'typeorm';

// Deuxième migration : rendre l'unicité de l'email insensible à la casse.
//
// La contrainte `UNIQUE (email)` compare les chaînes telles quelles.
// `Camille@exemple.test` et `camille@exemple.test` seraient deux comptes.
// L'index fonctionnel ci-dessous compare la version minuscule.
export class AjouterEmailNormaliseUtilisateur1765000100000
  implements MigrationInterface
{
  name = 'AjouterEmailNormaliseUtilisateur1765000100000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE UNIQUE INDEX utilisateur_email_normalise_cle
        ON utilisateur (lower(email))
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'DROP INDEX IF EXISTS utilisateur_email_normalise_cle',
    );
  }
}
