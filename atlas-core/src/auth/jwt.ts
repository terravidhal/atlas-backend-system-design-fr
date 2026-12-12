import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

// Minimal HS256 access tokens. They are short-lived and contain no secret:
// `sub` (user id), `email`, a `type` marker and the usual `iat` / `exp` / `jti`.
// A full JWT library would add a dependency for a format that is a few lines of
// base64url and HMAC; the verification here is deliberately strict.
//
// The access token is *not* the session. Revocation lives on the refresh token:
// an access token stays valid for its short TTL by design, which is why the TTL
// is measured in minutes, not days.

export interface AccessTokenInput {
  sub: string;
  email: string;
}

export interface AccessTokenPayload extends AccessTokenInput {
  type: 'access';
  iat: number;
  exp: number;
  jti: string;
}

export class InvalidAccessTokenError extends Error {
  constructor() {
    super('Invalid or expired access token.');
    this.name = 'InvalidAccessTokenError';
  }
}

const HEADER = { alg: 'HS256', typ: 'JWT' } as const;

export function signAccessToken(
  secret: string,
  ttlSeconds: number,
  input: AccessTokenInput,
  now: number = Date.now(),
): string {
  const issuedAt = Math.floor(now / 1000);
  const payload: AccessTokenPayload = {
    sub: input.sub,
    email: input.email,
    type: 'access',
    iat: issuedAt,
    exp: issuedAt + ttlSeconds,
    jti: randomBytes(16).toString('hex'),
  };

  const unsigned = `${encodeJson(HEADER)}.${encodeJson(payload)}`;
  const signature = sign(secret, unsigned);

  return `${unsigned}.${signature}`;
}

export function verifyAccessToken(
  secret: string,
  token: string,
  now: number = Date.now(),
): AccessTokenPayload {
  if (typeof token !== 'string') {
    throw new InvalidAccessTokenError();
  }

  const parts = token.split('.');

  if (parts.length !== 3) {
    throw new InvalidAccessTokenError();
  }

  const [encodedHeader, encodedPayload, encodedSignature] = parts;

  if (!signatureMatches(secret, `${encodedHeader}.${encodedPayload}`, encodedSignature)) {
    throw new InvalidAccessTokenError();
  }

  const header = decodeJson(encodedHeader);
  const payload = decodeJson(encodedPayload);

  if (
    !header ||
    header.alg !== 'HS256' ||
    !payload ||
    payload.type !== 'access' ||
    typeof payload.sub !== 'string' ||
    payload.sub.length === 0 ||
    typeof payload.email !== 'string' ||
    typeof payload.iat !== 'number' ||
    typeof payload.exp !== 'number' ||
    typeof payload.jti !== 'string' ||
    payload.exp <= Math.floor(now / 1000)
  ) {
    throw new InvalidAccessTokenError();
  }

  return {
    sub: payload.sub,
    email: payload.email,
    type: 'access',
    iat: payload.iat,
    exp: payload.exp,
    jti: payload.jti,
  };
}

function sign(secret: string, unsigned: string): string {
  return createHmac('sha256', secret).update(unsigned).digest('base64url');
}

function signatureMatches(
  secret: string,
  unsigned: string,
  provided: string,
): boolean {
  const expected = Buffer.from(sign(secret, unsigned));
  const actual = Buffer.from(provided);

  return (
    expected.length === actual.length && timingSafeEqual(expected, actual)
  );
}

function encodeJson(value: unknown): string {
  return Buffer.from(JSON.stringify(value), 'utf8').toString('base64url');
}

function decodeJson(value: string): Record<string, unknown> | null {
  try {
    const decoded = JSON.parse(
      Buffer.from(value, 'base64url').toString('utf8'),
    ) as unknown;

    return typeof decoded === 'object' && decoded !== null
      ? (decoded as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}
