import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

// Une ligne par échec de connexion. `cle_email` est une empreinte de l'email
// normalisé : on ne stocke pas l'email en clair pour une tentative ratée.
// La ligne ne sert qu'à compter les essais sur une fenêtre de temps.
@Entity({ name: 'tentative_connexion' })
export class TentativeConnexion {
  @PrimaryGeneratedColumn('identity', {
    type: 'bigint',
    generatedIdentity: 'ALWAYS',
  })
  id!: string;

  @Column({ name: 'cle_email', type: 'text' })
  cleEmail!: string;

  @CreateDateColumn({ name: 'cree_le', type: 'timestamptz' })
  creeLe!: Date;
}
