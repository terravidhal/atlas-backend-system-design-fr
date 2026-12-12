import {
  lireCookie,
  optionsCookieEffacement,
  optionsCookieSession,
} from './cookies.js';

describe('lireCookie', () => {
  it('trouve un cookie au milieu de plusieurs', () => {
    expect(lireCookie('a=1; session=abc123; b=2', 'session')).toBe('abc123');
  });

  it('renvoie null quand le cookie est absent', () => {
    expect(lireCookie('a=1; b=2', 'session')).toBeNull();
  });

  it('renvoie null sans en-tête', () => {
    expect(lireCookie(undefined, 'session')).toBeNull();
  });

  it('décode une valeur encodée', () => {
    expect(lireCookie('session=a%20b', 'session')).toBe('a b');
  });

  it('garde un signe égal dans la valeur', () => {
    expect(lireCookie('session=abc=def', 'session')).toBe('abc=def');
  });

  it('ignore une partie sans signe égal', () => {
    expect(lireCookie('a; session=abc123; b=2', 'session')).toBe('abc123');
  });

  it('renvoie null pour un en-tête vide', () => {
    expect(lireCookie('', 'session')).toBeNull();
  });

  it('tolère les espaces autour du nom', () => {
    expect(lireCookie(' session = abc123 ', 'session')).toBe('abc123');
  });
});

describe('options de cookie', () => {
  const sauvegarde = process.env.NODE_ENV;

  afterEach(() => {
    if (sauvegarde === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = sauvegarde;
    }
  });

  it('rend le cookie HttpOnly, SameSite=Lax et limité à la racine', () => {
    const options = optionsCookieSession(new Date('2026-12-05T18:00:00Z'));

    expect(options).toMatchObject({
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      expires: new Date('2026-12-05T18:00:00Z'),
    });
  });

  it('active Secure en production', () => {
    process.env.NODE_ENV = 'production';

    expect(optionsCookieSession(new Date()).secure).toBe(true);
    expect(optionsCookieEffacement().secure).toBe(true);
  });

  it('laisse Secure désactivé en développement', () => {
    process.env.NODE_ENV = 'development';

    expect(optionsCookieSession(new Date()).secure).toBe(false);
  });

  it('garde les mêmes attributs pour effacer le cookie', () => {
    // Arrange
    const options = optionsCookieEffacement();

    // Act / Assert : le chemin identique est indispensable pour supprimer le
    // bon cookie dans le navigateur.
    expect(options).toMatchObject({
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
    });
    expect(options).not.toHaveProperty('expires');
  });
});
