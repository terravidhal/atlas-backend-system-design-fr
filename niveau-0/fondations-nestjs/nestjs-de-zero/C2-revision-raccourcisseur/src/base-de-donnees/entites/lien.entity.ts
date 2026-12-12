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
import { Clic } from './clic.entity.js';
import { Etiquette } from './etiquette.entity.js';
import { Utilisateur } from './utilisateur.entity.js';

// Un lien court et son URL d'origine. Le statut n'est pas stocké : il est
// calculé à partir de `expireLe` et `supprimeLe`, comme dans la conception du
// projet 1. Cela évite une tâche de mise à jour et garantit une expiration
// toujours juste.
@Entity({ name: 'lien' })
export class Lien {
  // L'identifiant est un UUID : il n'est pas devinable et ne révèle pas le
  // nombre de liens créés. La base fournit `gen_random_uuid()` par défaut.
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 12, unique: true })
  code!: string;

  @Column({ name: 'url_originale', type: 'text' })
  urlOriginale!: string;

  @Column({ name: 'expire_le', type: 'timestamptz', nullable: true })
  expireLe!: Date | null;

  @Column({ name: 'supprime_le', type: 'timestamptz', nullable: true })
  supprimeLe!: Date | null;

  // Plusieurs liens appartiennent à un seul utilisateur. Le côté `ManyToOne`
  // possède la clé étrangère. `Relation<...>` garde le type lisible sans
  // exposer la classe au moment de la métadonnée de type.
  @Column({ name: 'proprietaire_id', type: 'bigint' })
  proprietaireId!: string;

  @ManyToOne(() => Utilisateur, (utilisateur) => utilisateur.liens, {
    nullable: false,
  })
  @JoinColumn({ name: 'proprietaire_id' })
  proprietaire!: Relation<Utilisateur>;

  @CreateDateColumn({ name: 'cree_le', type: 'timestamptz' })
  creeLe!: Date;

  // Un lien reçoit plusieurs clics. Le côté `OneToMany` ne possède pas la clé :
  // elle est dans `clic.lien_id`. La relation n'est jamais chargée par défaut.
  @OneToMany(() => Clic, (clic) => clic.lien)
  clics!: Relation<Clic[]>;

  // Côté propriétaire du plusieurs-à-plusieurs. `@JoinTable` décrit la table
  // `lien_etiquette` créée par la migration 0004.
  @ManyToMany(() => Etiquette, (etiquette) => etiquette.liens)
  @JoinTable({
    name: 'lien_etiquette',
    joinColumn: { name: 'lien_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'etiquette_id', referencedColumnName: 'id' },
  })
  etiquettes!: Relation<Etiquette[]>;
}
