import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ name: 'materiel' })
export class Materiel {
  @PrimaryGeneratedColumn('identity', {
    type: 'bigint',
    generatedIdentity: 'ALWAYS',
  })
  id!: string;

  // En B2, la clé étrangère est une simple colonne. Les relations TypeORM
  // (`ManyToOne`, `OneToMany`) arrivent au chapitre B9, quand le besoin de
  // naviguer entre objets sera expliqué.
  @Column({ name: 'proprietaire_id', type: 'bigint' })
  proprietaireId!: string;

  @Column({ type: 'text' })
  nom!: string;

  @Column({ type: 'text' })
  etat!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ name: 'masque_le', type: 'timestamptz', nullable: true })
  masqueLe!: Date | null;

  @CreateDateColumn({ name: 'cree_le', type: 'timestamptz' })
  creeLe!: Date;
}
