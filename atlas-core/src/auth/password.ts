import { argon2, randomBytes, timingSafeEqual } from 'node:crypto';

// Argon2id password hashing. The encoded value is a PHC string
// (`$argon2id$v=19$m=...,t=...,p=...$salt$hash`), so every hash carries the
// parameters needed to verify it. Changing the cost later does not break
// existing accounts.
//
// Node's native Argon2 (since v24.7.0) is used instead of an npm addon: it is
// the same RFC 9106 algorithm, it needs no compiled dependency, and it keeps
// the container image small. The asynchronous variant runs on the libuv
// threadpool, so a login does not block the event loop.

export interface Argon2Options {
  memoryKib: number;
  timeCost: number;
  parallelism: number;
}

// N1-2a: an optional wrapper around the costly derivation. When it is absent the
// functions behave exactly as before. `PasswordHasher` passes the measuring
// runner only when `HASH_INSTRUMENTATION=true`.
export type Argon2Operation = 'hash' | 'verify';

export type Argon2Runner = <T>(
  operation: Argon2Operation,
  task: () => Promise<T>,
) => Promise<T>;

// OWASP baseline: 19 MiB, two passes, one lane. The values are configurable so
// the real cost can be measured on the target machine.
export const DEFAULT_ARGON2_OPTIONS: Argon2Options = {
  memoryKib: 19456,
  timeCost: 2,
  parallelism: 1,
};

const SALT_BYTES = 16;
const TAG_BYTES = 32;
const ALGORITHM = 'argon2id';
const VERSION = 19;

const PHC_PATTERN =
  /^\$argon2id\$v=(\d+)\$m=(\d+),t=(\d+),p=(\d+)\$([A-Za-z0-9+/]+)\$([A-Za-z0-9+/]+)$/;

export async function hashPassword(
  password: string,
  options: Argon2Options = DEFAULT_ARGON2_OPTIONS,
  runner?: Argon2Runner,
): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const hash = await runDerivation('hash', password, salt, options, runner);

  return [
    '',
    ALGORITHM,
    `v=${VERSION}`,
    `m=${options.memoryKib},t=${options.timeCost},p=${options.parallelism}`,
    encode(salt),
    encode(hash),
  ].join('$');
}

export async function verifyPassword(
  password: string,
  encoded: string,
  runner?: Argon2Runner,
): Promise<boolean> {
  const parsed = parsePhc(encoded);

  if (!parsed) {
    return false;
  }

  try {
    const candidate = await runDerivation(
      'verify',
      password,
      parsed.salt,
      parsed.options,
      runner,
    );

    return (
      candidate.length === parsed.hash.length &&
      timingSafeEqual(candidate, parsed.hash)
    );
  } catch {
    // A malformed or unsupported hash must fail closed, not crash the login.
    return false;
  }
}

function runDerivation(
  operation: Argon2Operation,
  password: string,
  salt: Buffer,
  options: Argon2Options,
  runner: Argon2Runner | undefined,
): Promise<Buffer> {
  const task = (): Promise<Buffer> => derive(password, salt, options);

  return runner ? runner(operation, task) : task();
}

function derive(
  password: string,
  salt: Buffer,
  options: Argon2Options,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    argon2(
      ALGORITHM,
      {
        message: Buffer.from(password, 'utf8'),
        nonce: salt,
        parallelism: options.parallelism,
        tagLength: TAG_BYTES,
        memory: options.memoryKib,
        passes: options.timeCost,
      },
      (error, derivedKey) => {
        if (error) {
          reject(error);
          return;
        }

        resolve(derivedKey);
      },
    );
  });
}

interface ParsedPhc {
  salt: Buffer;
  hash: Buffer;
  options: Argon2Options;
}

function parsePhc(encoded: string): ParsedPhc | null {
  if (typeof encoded !== 'string') {
    return null;
  }

  const match = PHC_PATTERN.exec(encoded);

  if (!match) {
    return null;
  }

  const [, version, memory, timeCost, parallelism, salt, hash] = match;

  if (Number(version) !== VERSION) {
    return null;
  }

  return {
    salt: decode(salt),
    hash: decode(hash),
    options: {
      memoryKib: Number(memory),
      timeCost: Number(timeCost),
      parallelism: Number(parallelism),
    },
  };
}

function encode(value: Buffer): string {
  return value.toString('base64').replaceAll('=', '');
}

function decode(value: string): Buffer {
  return Buffer.from(value, 'base64');
}
