import { Inject, Injectable } from '@nestjs/common';
import type { User } from './domain/user.js';
import type { UserRepository } from './domain/user-repository.js';
import { USER_REPOSITORY } from './domain/user-repository.js';

// Application service for accounts. It contains no HTTP and no SQL. Password
// hashing is done by the auth module before calling `create`, so this service
// stores an opaque hash, never a password.
@Injectable()
export class UsersService {
  constructor(
    @Inject(USER_REPOSITORY) private readonly repository: UserRepository,
  ) {}

  create(user: User): Promise<void> {
    return this.repository.create(user);
  }

  findById(id: string): Promise<User | null> {
    return this.repository.findById(id);
  }

  findByEmail(email: string): Promise<User | null> {
    return this.repository.findByEmail(email);
  }
}
