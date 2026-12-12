import type { Relation } from 'typeorm';
import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Lien } from './lien.entity.js';

// Une étiquette range les liens. Le lien avec les liens est un
// plusieurs-à-plusieurs : un lien peut avoir plusieurs étiquettes et une
// étiquette regroupe plusieurs liens. La table de liaison est décrite dans la
// migration 0004, pas créée automatiquement (`synchronize: false`).
@Entity({ name: 'etiquette' })
export class Etiquette {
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
  // possédée par `Lien.etiquettes`. La relation reste explicite : elle n'est
  // chargée que si on la demande avec `relations`.
  @ManyToMany(() => Lien, (lien) => lien.etiquettes)
  liens!: Relation<Lien[]>;
}
