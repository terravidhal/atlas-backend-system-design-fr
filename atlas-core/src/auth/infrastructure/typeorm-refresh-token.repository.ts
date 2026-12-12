import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, IsNull, Repository } from 'typeorm';
import { RefreshTokenEntity } from '../../database/entities/refresh-token.entity.js';
import type {
  RefreshTokenRecord,
  RefreshTokenRepository,
} from '../domain/refresh-token-repository.js';

// SQL adapter for refresh tokens. `rotate` runs in a transaction so the old
// token cannot be revoked without the new one being stored (or the reverse).
@Injectable()
export class TypeOrmRefreshTokenRepository implements RefreshTokenRepository {
  constructor(
    @InjectRepository(RefreshTokenEntity)
    private readonly repository: Repository<RefreshTokenEntity>,
    private readonly dataSource: DataSource,
  ) {}

  async create(record: RefreshTokenRecord): Promise<void> {
    await this.repository.insert(toRow(record));
  }

  async findByHash(tokenHash: string): Promise<RefreshTokenRecord | null> {
    const row = await this.repository.findOne({ where: { tokenHash } });

    return row ? toDomain(row) : null;
  }

  async rotate(
    currentId: string,
    next: RefreshTokenRecord,
  ): Promise<boolean> {
    return this.dataSource.transaction(async (manager) => {
      const tokens = manager.getRepository(RefreshTokenEntity);
      await tokens.insert(toRow(next));

      const result = await tokens.update(
        { id: currentId, revokedAt: IsNull() },
        { revokedAt: new Date(), replacedById: next.id },
      );

      return (result.affected ?? 0) === 1;
    });
  }

  async revokeFamily(familyId: string): Promise<void> {
    await this.repository.update(
      { familyId, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
  }
}

function toRow(record: RefreshTokenRecord): RefreshTokenEntity {
  return {
    id: record.id,
    userId: record.userId,
    familyId: record.familyId,
    tokenHash: record.tokenHash,
    expiresAt: record.expiresAt,
    revokedAt: record.revokedAt,
    replacedById: record.replacedById,
    createdAt: record.createdAt,
  };
}

function toDomain(row: RefreshTokenEntity): RefreshTokenRecord {
  return {
    id: row.id,
    userId: row.userId,
    familyId: row.familyId,
    tokenHash: row.tokenHash,
    expiresAt: new Date(row.expiresAt),
    revokedAt: row.revokedAt ? new Date(row.revokedAt) : null,
    replacedById: row.replacedById ?? null,
    createdAt: new Date(row.createdAt),
  };
}
