import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { UserEntity } from '../../database/entities/user.entity.js';
import { UserEmailTakenError } from '../domain/user-errors.js';
import type { UserRepository } from '../domain/user-repository.js';
import { User } from '../domain/user.js';

// SQL adapter for the user repository port. It is the only place that knows the
// `users` table. A duplicate email is translated into a domain-level conflict
// so the service does not depend on a PostgreSQL error code.
@Injectable()
export class TypeOrmUserRepository implements UserRepository {
  constructor(
    @InjectRepository(UserEntity)
    private readonly repository: Repository<UserEntity>,
  ) {}

  async create(user: User): Promise<void> {
    try {
      await this.repository.insert(this.toRow(user));
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new UserEmailTakenError();
      }

      throw error;
    }
  }

  async findById(id: string): Promise<User | null> {
    const row = await this.repository.findOne({ where: { id } });

    return row ? this.toDomain(row) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const row = await this.repository.findOne({ where: { email } });

    return row ? this.toDomain(row) : null;
  }

  private toRow(user: User): UserEntity {
    const primitives = user.toPrimitives();

    return {
      id: primitives.id,
      email: primitives.email,
      passwordHash: user.passwordHash,
      createdAt: new Date(primitives.createdAt),
      updatedAt: new Date(primitives.updatedAt),
    };
  }

  private toDomain(row: UserEntity): User {
    return User.restore(
      {
        id: row.id,
        email: row.email,
        createdAt: new Date(row.createdAt).toISOString(),
        updatedAt: new Date(row.updatedAt).toISOString(),
      },
      row.passwordHash,
    );
  }
}

function isUniqueViolation(error: unknown): boolean {
  if (!(error instanceof QueryFailedError)) {
    return false;
  }

  const driverError = (error as QueryFailedError & {
    driverError?: { code?: string };
  }).driverError;

  return driverError?.code === '23505';
}
