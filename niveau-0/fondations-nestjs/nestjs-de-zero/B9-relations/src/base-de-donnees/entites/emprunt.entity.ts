import type { Relation } from 'typeorm';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Materiel } from './materiel.entity.js';
import { Utilisateur } from './utilisateur.entity.js';

@Entity({ name: 'emprunt' })
export class Emprunt {
  @PrimaryGeneratedColumn('identity', {
    type: 'bigint',
    generatedIdentity: 'ALWAYS',
  })
  id!: string;

  @Column({ name: 'materiel_id', type: 'bigint' })
  materielId!: string;

  // Chaque emprunt concerne un seul matériel. La relation réutilise la
  // colonne `materiel_id` déjà présente depuis B2.
  @ManyToOne(() => Materiel, (materiel) => materiel.emprunts, {
    nullable: false,
  })
  @JoinColumn({ name: 'materiel_id' })
  materiel!: Relation<Materiel>;

  @Column({ name: 'emprunteur_id', type: 'bigint' })
  emprunteurId!: string;

  // Chaque emprunt a un seul emprunteur. La relation réutilise la colonne
  // `emprunteur_id` déjà présente depuis B2.
  @ManyToOne(() => Utilisateur, (utilisateur) => utilisateur.emprunts, {
    nullable: false,
  })
  @JoinColumn({ name: 'emprunteur_id' })
  emprunteur!: Relation<Utilisateur>;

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
