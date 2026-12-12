import { BadRequestException } from '@nestjs/common';
import {
  CODE_PATTERN,
  CODES_RESERVES,
  codeValide,
  genererCodeCourt,
  validerCodeCourt,
} from './code-court.js';

describe('code court', () => {
  it('accepte un code de 4 à 12 caractères Base36', () => {
    expect(codeValide('abcd')).toBe(true);
    expect(codeValide('123456789012')).toBe(true);
    expect(CODE_PATTERN.test('abc')).toBe(false);
  });

  it('refuse un code réservé', () => {
    expect(codeValide('liens')).toBe(false);
    expect(() => validerCodeCourt('liens')).toThrow(BadRequestException);
    expect(CODES_RESERVES.has('liens')).toBe(true);
  });

  it('refuse un format invalide', () => {
    for (const code of ['abc', 'ABCD', 'abc-def', '1234567890123']) {
      expect(() => validerCodeCourt(code)).toThrow(BadRequestException);
    }
  });

  it('génère huit caractères Base36', () => {
    const code = genererCodeCourt();

    expect(code).toHaveLength(8);
    expect(code).toMatch(CODE_PATTERN);
    expect(codeValide(code)).toBe(true);
  });
});
