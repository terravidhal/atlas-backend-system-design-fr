import { describe, expect, it } from 'vitest';
import { ApplicationError } from '../../common/application-error.js';
import { validerUrlOriginale } from './url-originale.js';

describe('URL d’origine', () => {
  it('accepte http et https', () => {
    expect(validerUrlOriginale('http://example.com/a')).toBe(
      'http://example.com/a',
    );
    expect(validerUrlOriginale('https://example.com/a?b=1#c')).toBe(
      'https://example.com/a?b=1#c',
    );
  });

  it('refuse un schéma exécutable ou relatif', () => {
    for (const url of [
      'javascript:alert(1)',
      'data:text/html,hi',
      'ftp://example.com',
      '/relatif',
      'example.com',
    ]) {
      expect(() => validerUrlOriginale(url)).toThrowError(
        expect.objectContaining({ status: 400, code: 'URL_INVALIDE' }),
      );
    }
  });

  it('refuse les identifiants dans l’URL', () => {
    expect(() =>
      validerUrlOriginale('https://user:pass@hote.test/a'),
    ).toThrow(ApplicationError);
  });

  it('refuse les espaces, les URL vides et les URL trop longues', () => {
    expect(() => validerUrlOriginale('')).toThrow(ApplicationError);
    expect(() => validerUrlOriginale('https://example.com/a b')).toThrow(
      ApplicationError,
    );
    expect(() =>
      validerUrlOriginale(`https://example.com/${'a'.repeat(2048)}`),
    ).toThrow(ApplicationError);
  });
});
