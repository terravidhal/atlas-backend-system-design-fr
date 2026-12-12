import {
  MIGRATIONS_DEVELOPPEMENT,
  MIGRATIONS_PRODUCTION,
  construireOptionsBase,
  optionsDepuisEnvironnement,
} from './database.config.js';

const URL_VALIDE = 'postgres://raccourcisseur:dev_seulement@localhost:5432/raccourcisseur';

let environnementInitial: NodeJS.ProcessEnv;

beforeEach(() => {
  environnementInitial = { ...process.env };
});

afterEach(() => {
  process.env = { ...environnementInitial };
});

describe('construireOptionsBase', () => {
  it('transmet l’URL et la journalisation sans deviner le schéma', () => {
    // Act
    const options = construireOptionsBase({
      url: URL_VALIDE,
      logging: true,
    });

    // Assert
    expect(options.type).toBe('postgres');
    expect(options).toMatchObject({ url: URL_VALIDE });
    expect(options.logging).toBe(true);
    expect(options.synchronize).toBe(false);
    expect(options.migrationsRun).toBe(false);
    expect(options.migrationsTableName).toBe('migrations');
    expect(options.entities).toHaveLength(6);
  });

  it('garde la journalisation désactivée quand elle vaut false', () => {
    // Act
    const options = construireOptionsBase({
      url: URL_VALIDE,
      logging: false,
    });

    // Assert
    expect(options.logging).toBe(false);
  });
});

describe('optionsDepuisEnvironnement', () => {
  it('lit une configuration valide et applique les valeurs par défaut', () => {
    // Arrange
    process.env.NODE_ENV = 'development';
    process.env.DATABASE_URL = URL_VALIDE;
    delete process.env.DATABASE_LOGGING;
    delete process.env.PORT;

    // Act
    const options = optionsDepuisEnvironnement();

    // Assert
    expect(options).toMatchObject({ url: URL_VALIDE });
    expect(options.logging).toBe(false);
    expect(options.synchronize).toBe(false);
  });

  it('lit les migrations TypeScript en développement', () => {
    // Arrange
    process.env.NODE_ENV = 'development';
    process.env.DATABASE_URL = URL_VALIDE;

    // Act
    const options = optionsDepuisEnvironnement();

    // Assert
    expect(options.migrations).toEqual(MIGRATIONS_DEVELOPPEMENT);
  });

  it('lit les migrations compilées en production', () => {
    // Arrange
    process.env.NODE_ENV = 'production';
    process.env.DATABASE_URL = URL_VALIDE;

    // Act
    const options = optionsDepuisEnvironnement();

    // Assert
    expect(options.migrations).toEqual(MIGRATIONS_PRODUCTION);
    expect(options.synchronize).toBe(false);
  });

  it('refuse de construire une source sans DATABASE_URL', () => {
    // Arrange
    delete process.env.DATABASE_URL;

    // Act / Assert
    expect(() => optionsDepuisEnvironnement()).toThrow(/obligatoire/);
  });
});
