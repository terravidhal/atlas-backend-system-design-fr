import { randomUUID } from 'node:crypto';
import { UserDomainError } from './user-errors.js';

const EMAIL_MAX_LENGTH = 320;

export interface UserPrimitives {
  id: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

// A user account. The domain normalizes the email and refuses an empty one.
// The password hash is kept as an opaque value: the domain never sees a
// plaintext password, and `toPrimitives()` never exposes the hash.
export class User {
  private constructor(
    private readonly props: UserPrimitives,
    private readonly passwordHashValue: string,
  ) {}

  static create(email: string, passwordHash: string): User {
    const now = new Date().toISOString();

    return new User(
      {
        id: randomUUID(),
        email: normalizeEmail(email),
        createdAt: now,
        updatedAt: now,
      },
      requireHash(passwordHash),
    );
  }

  static restore(input: UserPrimitives, passwordHash: string): User {
    return new User({ ...input }, passwordHash);
  }

  get id(): string {
    return this.props.id;
  }

  get email(): string {
    return this.props.email;
  }

  get passwordHash(): string {
    return this.passwordHashValue;
  }

  toPrimitives(): UserPrimitives {
    return { ...this.props };
  }
}

export function normalizeEmail(value: string): string {
  const email = typeof value === 'string' ? value.trim().toLowerCase() : '';

  if (email.length === 0) {
    throw new UserDomainError('User email must not be empty.');
  }

  if (email.length > EMAIL_MAX_LENGTH) {
    throw new UserDomainError(
      `User email must be at most ${EMAIL_MAX_LENGTH} characters.`,
    );
  }

  return email;
}

function requireHash(value: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new UserDomainError('User password hash must not be empty.');
  }

  return value;
}
