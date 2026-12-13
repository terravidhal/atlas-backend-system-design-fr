import { BadRequestException } from '@nestjs/common';
import {
  LONGUEUR_MAX_URL,
  validerUrlOriginale,
} from './url-originale.js';

describe('URL originale', () => {
  it('accepte http et https', () => {
    expect(validerUrlOriginale('https://example.com/a?b=1')).toBe(
      'https://example.com/a?b=1',
    );
    expect(validerUrlOriginale('http://example.com/')).toBe(
      'http://example.com/',
    );
  });

  it('refuse une URL vide ou trop longue', () => {
    expect(() => validerUrlOriginale('')).toThrow(BadRequestException);
    expect(() =>
      validerUrlOriginale(`https://example.com/${'a'.repeat(LONGUEUR_MAX_URL)}`),
    ).toThrow(BadRequestException);
  });

  it('refuse un schéma non http', () => {
    for (const url of ['javascript:alert(1)', 'ftp://example.com', 'data:text/plain,x']) {
      expect(() => validerUrlOriginale(url)).toThrow(BadRequestException);
    }
  });

  it('refuse une URL relative ou invalide', () => {
    expect(() => validerUrlOriginale('/chemin')).toThrow(BadRequestException);
    expect(() => validerUrlOriginale('http://')).toThrow(BadRequestException);
  });

  it('refuse un espace ou un caractère de contrôle', () => {
    expect(() => validerUrlOriginale('https://example.com/a b')).toThrow(
      BadRequestException,
    );
    expect(() => validerUrlOriginale('https://example.com/a\nb')).toThrow(
      BadRequestException,
    );
  });

  it('refuse des identifiants dans l’URL', () => {
    expect(() =>
      validerUrlOriginale('https://user:pass@hote.test/'),
    ).toThrow(BadRequestException);
  });
});
