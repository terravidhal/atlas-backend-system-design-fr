import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

// Une entité TypeORM décrit une table. Chaque propriété devient une colonne.
// Le nom de la table est écrit explicitement pour rester lisible en SQL.
@Entity({ name: 'utilisateur' })
export class Utilisateur {
  // PostgreSQL renvoie un bigint sous forme de chaîne pour ne pas perdre de
  // précision. Le domaine convertit plus tard en nombre quand c'est utile.
  @PrimaryGeneratedColumn('identity', {
    type: 'bigint',
    generatedIdentity: 'ALWAYS',
  })
  id!: string;

  // L'unicité est aussi protégée par la base : contrainte `UNIQUE (email)`
  // et index `utilisateur_email_normalise_cle` sur `lower(email)`.
  @Column({ type: 'text', unique: true })
  email!: string;

  @Column({ type: 'text' })
  nom!: string;

  @Column({ name: 'mot_de_passe_hash', type: 'text' })
  motDePasseHash!: string;

  @Column({ type: 'text', default: 'membre' })
  role!: string;

  @Column({ type: 'text', default: 'actif' })
  statut!: string;

  @CreateDateColumn({ name: 'cree_le', type: 'timestamptz' })
  creeLe!: Date;
}
