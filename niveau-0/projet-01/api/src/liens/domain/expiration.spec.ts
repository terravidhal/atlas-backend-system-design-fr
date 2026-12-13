import { describe, expect, it } from 'vitest';
import { validerExpiration } from './expiration.js';

const MAINTENANT = new Date('2026-11-29T12:00:00.000Z');

describe('expiration', () => {
  it('accepte une date future', () => {
    const date = validerExpiration('2027-01-01T00:00:00.000Z', MAINTENANT);
    expect(date?.toISOString()).toBe('2027-01-01T00:00:00.000Z');
  });

  it('accepte l’absence d’expiration', () => {
    expect(validerExpiration(undefined, MAINTENANT)).toBeNull();
  });

  it('refuse une date passée, invalide ou sans heure', () => {
    for (const valeur of [
      '2026-11-29T11:59:59.000Z',
      'pas une date',
      '2027-01-01',
    ]) {
      expect(() => validerExpiration(valeur, MAINTENANT)).toThrowError(
        expect.objectContaining({
          status: 400,
          code: 'DATE_EXPIRATION_INVALIDE',
        }),
      );
    }
  });
});
