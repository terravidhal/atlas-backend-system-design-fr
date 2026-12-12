import type { Relation } from 'typeorm';
import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Materiel } from './materiel.entity.js';

// Une catégorie de catalogue. Le lien avec les matériels est un plusieurs-à-
// plusieurs : un matériel peut avoir plusieurs catégories et une catégorie
// regroupe plusieurs matériels. La table de liaison est décrite dans la
// migration 0005, pas créée automatiquement (`synchronize: false`).
@Entity({ name: 'categorie' })
export class Categorie {
  @PrimaryGeneratedColumn('identity', {
    type: 'bigint',
    generatedIdentity: 'ALWAYS',
  })
  id!: string;

  // Le nom est affiché. Le slug sert aux filtres d'URL et reste stable même si
  // le nom change un jour.
  @Column({ type: 'text', unique: true })
  nom!: string;

  @Column({ type: 'text', unique: true })
  slug!: string;

  @CreateDateColumn({ name: 'cree_le', type: 'timestamptz' })
  creeLe!: Date;

  // Côté inverse : il n'y a pas de `@JoinTable` ici. La table de liaison est
  // possédée par `Materiel.categories`. La relation reste explicite : elle
  // n'est chargée que si on la demande avec `relations`.
  @ManyToMany(() => Materiel, (materiel) => materiel.categories)
  materiels!: Relation<Materiel[]>;
}
