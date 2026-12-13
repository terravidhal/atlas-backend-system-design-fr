import type { Relation } from 'typeorm';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Categorie } from './categorie.entity.js';
import { Emprunt } from './emprunt.entity.js';
import { Utilisateur } from './utilisateur.entity.js';

@Entity({ name: 'materiel' })
export class Materiel {
  @PrimaryGeneratedColumn('identity', {
    type: 'bigint',
    generatedIdentity: 'ALWAYS',
  })
  id!: string;

  // La colonne existe depuis B2. La relation ci-dessous réutilise la même
  // colonne `proprietaire_id` : aucune migration n'est nécessaire pour la
  // partie un-à-plusieurs déjà prévue au modèle.
  @Column({ name: 'proprietaire_id', type: 'bigint' })
  proprietaireId!: string;

  // Plusieurs matériels appartiennent à un seul utilisateur. Le côté
  // `ManyToOne` possède la clé étrangère. `Relation<...>` garde le type
  // lisible sans exposer la classe au moment de la métadonnée de type.
  @ManyToOne(() => Utilisateur, (utilisateur) => utilisateur.materiels, {
    nullable: false,
  })
  @JoinColumn({ name: 'proprietaire_id' })
  proprietaire!: Relation<Utilisateur>;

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

  // Un matériel peut être demandé plusieurs fois. Le côté `OneToMany` ne
  // possède pas la clé : elle est dans `emprunt.materiel_id`.
  @OneToMany(() => Emprunt, (emprunt) => emprunt.materiel)
  emprunts!: Relation<Emprunt[]>;

  // Côté propriétaire du plusieurs-à-plusieurs. `@JoinTable` décrit la table
  // `materiel_categorie` créée par la migration 0005.
  @ManyToMany(() => Categorie, (categorie) => categorie.materiels)
  @JoinTable({
    name: 'materiel_categorie',
    joinColumn: { name: 'materiel_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'categorie_id', referencedColumnName: 'id' },
  })
  categories!: Relation<Categorie[]>;
}
