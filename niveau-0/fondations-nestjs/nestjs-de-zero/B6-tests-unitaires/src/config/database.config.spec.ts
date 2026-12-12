import { construireOptionsBase, lireUrlBase } from './database.config.js';

const URL_VALIDE = 'postgres://prets:dev_seulement@localhost:5432/prets';
let urlInitiale: string | undefined;

beforeEach(() => {
  urlInitiale = process.env.DATABASE_URL;
});

afterEach(() => {
  if (urlInitiale === undefined) {
    delete process.env.DATABASE_URL;
  } else {
    process.env.DATABASE_URL = urlInitiale;
  }
});

describe('lireUrlBase', () => {
  it('refuse une variable absente', () => {
    delete process.env.DATABASE_URL;

    expect(() => lireUrlBase()).toThrow(/DATABASE_URL est obligatoire/);
  });

  it('refuse une chaîne qui n’est pas une URL', () => {
    process.env.DATABASE_URL = 'pas-une-url';

    expect(() => lireUrlBase()).toThrow(/mal formée/);
  });

  it('refuse un protocole autre que PostgreSQL', () => {
    process.env.DATABASE_URL = 'mysql://prets:secret@localhost:3306/prets';

    expect(() => lireUrlBase()).toThrow(/postgres/);
  });

  it('accepte une URL PostgreSQL', () => {
    process.env.DATABASE_URL = URL_VALIDE;

    expect(lireUrlBase()).toBe(URL_VALIDE);
  });
});

describe('construireOptionsBase', () => {
  it('désactive la synchronisation automatique du schéma', () => {
    process.env.DATABASE_URL = URL_VALIDE;

    const options = construireOptionsBase();

    expect(options.synchronize).toBe(false);
    expect(options.migrationsRun).toBe(false);
  });
});
