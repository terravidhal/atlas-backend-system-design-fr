import { BadRequestException } from '@nestjs/common';
import { validerExpiration } from './expiration.js';

const MAINTENANT = new Date('2026-12-07T10:00:00Z');

describe('expiration', () => {
  it('renvoie null sans valeur', () => {
    expect(validerExpiration(undefined, MAINTENANT)).toBeNull();
    expect(validerExpiration(null, MAINTENANT)).toBeNull();
    expect(validerExpiration('', MAINTENANT)).toBeNull();
  });

  it('accepte une date future', () => {
    expect(
      validerExpiration('2026-12-08T10:00:00Z', MAINTENANT)?.toISOString(),
    ).toBe('2026-12-08T10:00:00.000Z');
  });

  it('refuse un format non ISO', () => {
    expect(() => validerExpiration('08/12/2026', MAINTENANT)).toThrow(
      BadRequestException,
    );
  });

  it('refuse une date impossible', () => {
    expect(() =>
      validerExpiration('2026-02-31T10:00:00Z', MAINTENANT),
    ).toThrow(BadRequestException);
  });

  it('refuse une date passée ou égale', () => {
    expect(() =>
      validerExpiration('2026-12-06T10:00:00Z', MAINTENANT),
    ).toThrow(BadRequestException);
    expect(() =>
      validerExpiration('2026-12-07T10:00:00Z', MAINTENANT),
    ).toThrow(BadRequestException);
  });
});
