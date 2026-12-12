import { UserDomainError } from './user-errors.js';
import { normalizeEmail, User } from './user.js';

describe('User', () => {
  it('normalizes the email and hides the password hash from primitives', () => {
    const user = User.create('  New@Example.TEST ', 'hash-value');
    const primitives = user.toPrimitives();

    expect(primitives.email).toBe('new@example.test');
    expect(primitives.id).toBeDefined();
    expect(user.id).toBe(primitives.id);
    expect(user.email).toBe('new@example.test');
    expect(user.passwordHash).toBe('hash-value');
    expect(
      (primitives as unknown as Record<string, unknown>).passwordHash,
    ).toBeUndefined();
  });

  it('refuses an empty email', () => {
    expect(() => User.create('   ', 'hash-value')).toThrow(UserDomainError);
  });

  it('refuses an empty password hash', () => {
    expect(() => User.create('user@example.test', '   ')).toThrow(
      UserDomainError,
    );
  });

  it('restores a user without changing its data', () => {
    const primitives = {
      id: '9f1d1c2e-3b4a-4c5d-8e6f-7a8b9c0d1e2f',
      email: 'user@example.test',
      createdAt: '2026-12-08T10:00:00.000Z',
      updatedAt: '2026-12-08T10:00:00.000Z',
    };

    const user = User.restore(primitives, 'hash-value');

    expect(user.toPrimitives()).toEqual(primitives);
    expect(normalizeEmail(' USER@Example.test ')).toBe('user@example.test');
  });
});
