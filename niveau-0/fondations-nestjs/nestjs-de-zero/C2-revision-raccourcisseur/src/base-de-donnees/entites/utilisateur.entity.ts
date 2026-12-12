import type { Relation } from 'typeorm';
import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { Role } from '../../utilisateurs/domain/role.js';
import { Lien } from './lien.entity.js';

// Une entité TypeORM décrit une table. Chaque propriété devient une colonne.
// Le nom de la table est écrit explicitement pour rester lisible en SQL.
@Entity({ name: 'utilisateur' })
export class Utilisateur {
  // PostgreSQL renvoie un bigint sous forme de chaîne pour ne pas perdre de
  // précision. Le domaine convertit plus tard en nombre quand c'est utile.
  @PrimaryGeneratedColumn('identity', {
    type: 'bigint',
    generatedIdentity: 'ALWAYS',
  })
  id!: string;

  // L'unicité est aussi protégée par la base : contrainte `UNIQUE (email)`
  // et index `utilisateur_email_normalise_cle` sur `lower(email)`.
  @Column({ type: 'text', unique: true })
  email!: string;

  @Column({ type: 'text' })
  nom!: string;

  @Column({ name: 'mot_de_passe_hash', type: 'text' })
  motDePasseHash!: string;

  // La colonne est protégée par une contrainte CHECK (migration 0005). Le type
  // TypeScript reprend les mêmes valeurs pour que les oublis se voient à la
  // compilation, pas en production.
  @Column({ type: 'text', default: 'utilisateur' })
  role!: Role;

  @Column({ type: 'text', default: 'actif' })
  statut!: string;

  @CreateDateColumn({ name: 'cree_le', type: 'timestamptz' })
  creeLe!: Date;

  // Un utilisateur crée plusieurs liens. Le côté propriétaire de la clé
  // étrangère est `Lien.proprietaire` ; ici on décrit seulement le retour.
  @OneToMany(() => Lien, (lien) => lien.proprietaire)
  liens!: Relation<Lien[]>;
}
