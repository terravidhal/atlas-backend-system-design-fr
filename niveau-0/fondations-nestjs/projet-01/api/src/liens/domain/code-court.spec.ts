import { describe, expect, it } from 'vitest';
import { ApplicationError } from '../../common/application-error.js';
import {
  CODE_PATTERN,
  codeValide,
  genererCodeCourt,
  validerCodeCourt,
} from './code-court.js';

describe('code court', () => {
  it('accepte un alias conforme', () => {
    expect(validerCodeCourt('systeme1')).toBe('systeme1');
  });

  it('refuse un alias trop court, trop long ou avec majuscules', () => {
    for (const code of ['abc', 'abcdefghijklm', 'Systeme1', 'sys-teme']) {
      expect(() => validerCodeCourt(code)).toThrow(ApplicationError);
    }
  });

  it('refuse les codes réservés', () => {
    for (const code of ['liens', 'sante', 'docs', 'api']) {
      expect(() => validerCodeCourt(code)).toThrowError(
        expect.objectContaining({ status: 400, code: 'CODE_RESERVE' }),
      );
    }
  });

  it('génère un code Base36 de 8 caractères', () => {
    for (let index = 0; index < 50; index += 1) {
      const code = genererCodeCourt();
      expect(code).toHaveLength(8);
      expect(CODE_PATTERN.test(code)).toBe(true);
      expect(codeValide(code)).toBe(true);
    }
  });
});
