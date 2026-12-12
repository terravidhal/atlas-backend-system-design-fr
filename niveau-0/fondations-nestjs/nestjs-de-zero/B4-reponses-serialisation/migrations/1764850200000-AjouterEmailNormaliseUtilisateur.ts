import type { MigrationInterface, QueryRunner } from 'typeorm';

// Troisième migration : rendre l'unicité de l'email insensible à la casse.
//
// La contrainte `UNIQUE (email)` de B2 compare les chaînes telles quelles.
// `Camille@exemple.test` et `camille@exemple.test` seraient donc deux valeurs
// différentes. L'index fonctionnel ci-dessous compare la version minuscule :
// il protège la règle « un email = un compte » au niveau de la base.
export class AjouterEmailNormaliseUtilisateur1764850200000
  implements MigrationInterface
{
  name = 'AjouterEmailNormaliseUtilisateur1764850200000';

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
