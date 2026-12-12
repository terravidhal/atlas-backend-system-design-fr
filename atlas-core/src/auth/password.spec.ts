import { hashPassword, verifyPassword } from './password.js';

const FAST = { memoryKib: 8192, timeCost: 1, parallelism: 1 };

describe('password hashing', () => {
  it('produces an argon2id PHC string with the configured parameters', async () => {
    const encoded = await hashPassword('correct horse battery staple', FAST);

    expect(encoded).toMatch(
      /^\$argon2id\$v=19\$m=8192,t=1,p=1\$[A-Za-z0-9+/]+\$[A-Za-z0-9+/]+$/,
    );
  });

  it('verifies the right password and refuses a wrong one', async () => {
    const encoded = await hashPassword('correct horse battery staple', FAST);

    await expect(
      verifyPassword('correct horse battery staple', encoded),
    ).resolves.toBe(true);
    await expect(verifyPassword('wrong password', encoded)).resolves.toBe(
      false,
    );
  });

  it('uses a fresh salt for every hash', async () => {
    const first = await hashPassword('same password', FAST);
    const second = await hashPassword('same password', FAST);

    expect(first).not.toBe(second);
    await expect(verifyPassword('same password', first)).resolves.toBe(true);
    await expect(verifyPassword('same password', second)).resolves.toBe(true);
  });

  it('fails closed on a malformed hash', async () => {
    await expect(verifyPassword('password', 'not-a-phc-string')).resolves.toBe(
      false,
    );
    await expect(
      verifyPassword(
        'password',
        '$argon2id$v=19$m=8192,t=1,p=1$bad$bad$too-many-parts',
      ),
    ).resolves.toBe(false);
  });

  it('fails closed on an unsupported version', async () => {
    const encoded = await hashPassword('password', FAST);
    const unsupported = encoded.replace('$v=19$', '$v=16$');

    await expect(verifyPassword('password', unsupported)).resolves.toBe(false);
  });

  it('forwards hash and verify derivations through the optional runner', async () => {
    const operations: string[] = [];
    const runner = async <T>(
      operation: 'hash' | 'verify',
      task: () => Promise<T>,
    ): Promise<T> => {
      operations.push(operation);
      return task();
    };

    const encoded = await hashPassword(
      'correct horse battery staple',
      FAST,
      runner,
    );

    await expect(
      verifyPassword('correct horse battery staple', encoded, runner),
    ).resolves.toBe(true);

    expect(operations).toEqual(['hash', 'verify']);
  });
});
