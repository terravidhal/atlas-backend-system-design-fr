import { Column, Entity, PrimaryColumn } from 'typeorm';

// A refresh token is stored as a SHA-256 hash, never in clear text: a database
// leak must not hand out usable sessions. A `family_id` groups every rotation
// of one login. If a revoked token is presented again, the whole family is
// revoked (reuse detection).
@Entity({ name: 'refresh_tokens' })
export class RefreshTokenEntity {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ name: 'family_id', type: 'uuid' })
  familyId: string;

  @Column({ name: 'token_hash', type: 'char', length: 64 })
  tokenHash: string;

  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt: Date;

  @Column({ name: 'revoked_at', type: 'timestamptz', nullable: true })
  revokedAt: Date | null;

  @Column({ name: 'replaced_by_id', type: 'uuid', nullable: true })
  replacedById: string | null;

  @Column({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
