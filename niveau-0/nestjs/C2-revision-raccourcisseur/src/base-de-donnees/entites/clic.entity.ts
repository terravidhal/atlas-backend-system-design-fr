import type { Relation } from 'typeorm';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Lien } from './lien.entity.js';

// Une redirection réussie. Un clic n'est jamais modifié et ne contient aucune
// donnée personnelle : ni adresse IP, ni en-tête de navigateur, ni cookie.
@Entity({ name: 'clic' })
export class Clic {
  @PrimaryGeneratedColumn('identity', {
    type: 'bigint',
    generatedIdentity: 'ALWAYS',
  })
  id!: string;

  @Column({ name: 'lien_id', type: 'uuid' })
  lienId!: string;

  @CreateDateColumn({ name: 'clique_le', type: 'timestamptz' })
  cliqueLe!: Date;

  @ManyToOne(() => Lien, (lien) => lien.clics, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'lien_id' })
  lien!: Relation<Lien>;
}
