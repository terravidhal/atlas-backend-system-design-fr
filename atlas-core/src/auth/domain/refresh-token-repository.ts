export interface RefreshTokenRecord {
  id: string;
  userId: string;
  familyId: string;
  tokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
  replacedById: string | null;
  createdAt: Date;
}

// Port for refresh-token storage. Rotation is one atomic step: insert the new
// token and revoke the old one only if it was still active. A concurrent
// rotation of the same token therefore loses cleanly instead of creating two
// valid sessions.
export interface RefreshTokenRepository {
  create(record: RefreshTokenRecord): Promise<void>;
  findByHash(tokenHash: string): Promise<RefreshTokenRecord | null>;
  rotate(currentId: string, next: RefreshTokenRecord): Promise<boolean>;
  revokeFamily(familyId: string): Promise<void>;
}

export const REFRESH_TOKEN_REPOSITORY = Symbol('RefreshTokenRepository');
