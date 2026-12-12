import type { User } from './user.js';

// Port for user persistence. The auth module depends on this interface, not on
// TypeORM, so password and token logic can be tested with an in-memory
// repository.
export interface UserRepository {
  create(user: User): Promise<void>;
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
}

export const USER_REPOSITORY = Symbol('UserRepository');
