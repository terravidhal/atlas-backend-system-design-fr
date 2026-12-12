import { Column, Entity, PrimaryColumn } from 'typeorm';

// A user account. The email is stored normalized (lowercase, trimmed) in both
// the domain and the table, and a UNIQUE constraint prevents a race from
// creating two accounts with the same address. The password hash is an
// Argon2id PHC string; no plaintext password is ever stored.
@Entity({ name: 'users' })
export class UserEntity {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 320 })
  email: string;

  @Column({ name: 'password_hash', type: 'varchar', length: 255 })
  passwordHash: string;

  @Column({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @Column({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
