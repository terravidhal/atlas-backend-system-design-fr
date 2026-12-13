import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

// Une ligne par session ouverte. `jeton_hash` est l'empreinte SHA-256 du jeton
// remis au navigateur : le jeton en clair n'est jamais écrit en base.
@Entity({ name: 'session_utilisateur' })
export class SessionUtilisateur {
  @PrimaryGeneratedColumn('identity', {
    type: 'bigint',
    generatedIdentity: 'ALWAYS',
  })
  id!: string;

  @Column({ name: 'utilisateur_id', type: 'bigint' })
  utilisateurId!: string;

  @Column({ name: 'jeton_hash', type: 'text', unique: true })
  jetonHash!: string;

  @CreateDateColumn({ name: 'cree_le', type: 'timestamptz' })
  creeLe!: Date;

  @Column({ name: 'expire_le', type: 'timestamptz' })
  expireLe!: Date;
}
