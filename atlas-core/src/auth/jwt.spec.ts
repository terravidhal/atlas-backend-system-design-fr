import {
  InvalidAccessTokenError,
  signAccessToken,
  verifyAccessToken,
} from './jwt.js';

const SECRET = 'a'.repeat(48);
const NOW = Date.parse('2026-12-08T10:00:00.000Z');

describe('access tokens', () => {
  it('signs and verifies a valid token', () => {
    const token = signAccessToken(
      SECRET,
      900,
      { sub: 'user-1', email: 'user@example.test' },
      NOW,
    );

    const payload = verifyAccessToken(SECRET, token, NOW + 1000);

    expect(payload).toMatchObject({
      sub: 'user-1',
      email: 'user@example.test',
      type: 'access',
    });
    expect(payload.exp - payload.iat).toBe(900);
  });

  it('refuses an expired token', () => {
    const token = signAccessToken(
      SECRET,
      60,
      { sub: 'user-1', email: 'user@example.test' },
      NOW,
    );

    expect(() =>
      verifyAccessToken(SECRET, token, NOW + 61_000),
    ).toThrow(InvalidAccessTokenError);
  });

  it('refuses a token signed with another secret', () => {
    const token = signAccessToken(
      SECRET,
      900,
      { sub: 'user-1', email: 'user@example.test' },
      NOW,
    );

    expect(() => verifyAccessToken('b'.repeat(48), token, NOW)).toThrow(
      InvalidAccessTokenError,
    );
  });

  it('refuses a tampered payload', () => {
    const token = signAccessToken(
      SECRET,
      900,
      { sub: 'user-1', email: 'user@example.test' },
      NOW,
    );
    const [header, , signature] = token.split('.');
    const forged = Buffer.from(
      JSON.stringify({
        sub: 'user-2',
        email: 'attacker@example.test',
        type: 'access',
        iat: Math.floor(NOW / 1000),
        exp: Math.floor(NOW / 1000) + 900,
        jti: 'forged',
      }),
      'utf8',
    ).toString('base64url');

    expect(() =>
      verifyAccessToken(SECRET, `${header}.${forged}.${signature}`, NOW),
    ).toThrow(InvalidAccessTokenError);
  });

  it('refuses a malformed token', () => {
    expect(() => verifyAccessToken(SECRET, 'broken', NOW)).toThrow(
      InvalidAccessTokenError,
    );
    expect(() => verifyAccessToken(SECRET, 'a.b.c', NOW)).toThrow(
      InvalidAccessTokenError,
    );
  });
});
