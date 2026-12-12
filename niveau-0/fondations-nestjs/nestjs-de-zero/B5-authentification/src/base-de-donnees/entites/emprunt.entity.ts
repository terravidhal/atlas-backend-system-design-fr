import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ name: 'emprunt' })
export class Emprunt {
  @PrimaryGeneratedColumn('identity', {
    type: 'bigint',
    generatedIdentity: 'ALWAYS',
  })
  id!: string;

  @Column({ name: 'materiel_id', type: 'bigint' })
  materielId!: string;

  @Column({ name: 'emprunteur_id', type: 'bigint' })
  emprunteurId!: string;

  // Le type PostgreSQL `date` représente une date de calendrier, sans heure.
  // TypeORM le renvoie sous forme de chaîne `AAAA-MM-JJ`.
  @Column({ name: 'debut_le', type: 'date' })
  debutLe!: string;

  @Column({ name: 'retour_prevu_le', type: 'date' })
  retourPrevuLe!: string;

  @Column({ name: 'retourne_le', type: 'date', nullable: true })
  retourneLe!: string | null;

  @Column({ type: 'text', default: 'en_attente' })
  statut!: string;

  @CreateDateColumn({ name: 'cree_le', type: 'timestamptz' })
  creeLe!: Date;
}
