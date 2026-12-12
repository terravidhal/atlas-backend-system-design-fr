import {
  ENVIRONNEMENTS,
  estEnProduction,
  estEnvironnementValide,
  fichiersEnvironnement,
  lireEnvironnement,
  validerEnvironnement,
} from './environnement.js';
import {
  NOM_APPLICATION,
  configuration,
  construireConfiguration,
} from './configuration.js';

const URL_VALIDE = 'postgres://raccourcisseur:dev_seulement@localhost:5432/raccourcisseur';
const URL_SANS_ESPACE = URL_VALIDE;
let environnementInitial: NodeJS.ProcessEnv;

beforeEach(() => {
  environnementInitial = { ...process.env };
  delete process.env.NODE_ENV;
});

afterEach(() => {
  process.env = { ...environnementInitial };
});

describe('lireEnvironnement', () => {
  it('vaut development quand NODE_ENV est absent', () => {
    expect(lireEnvironnement()).toBe('development');
  });

  it('vaut development quand NODE_ENV est vide', () => {
    expect(lireEnvironnement('   ')).toBe('development');
  });

  it('normalise les espaces et la casse', () => {
    expect(lireEnvironnement(' PRODUCTION ')).toBe('production');
  });

  it('accepte test', () => {
    expect(lireEnvironnement('test')).toBe('test');
  });

  it('refuse une valeur inconnue', () => {
    expect(() => lireEnvironnement('dev')).toThrow(/NODE_ENV invalide/);
  });
});

describe('estEnvironnementValide', () => {
  it('reconnaît les trois environnements', () => {
    for (const environnement of ENVIRONNEMENTS) {
      expect(estEnvironnementValide(environnement)).toBe(true);
    }
  });

  it('refuse une chaîne inconnue ou une valeur non textuelle', () => {
    expect(estEnvironnementValide('dev')).toBe(false);
    expect(estEnvironnementValide(undefined)).toBe(false);
  });
});

describe('fichiersEnvironnement', () => {
  it('ordonne les fichiers du plus précis au plus général', () => {
    expect(fichiersEnvironnement('production')).toEqual([
      '.env.production.local',
      '.env.production',
      '.env.local',
      '.env',
    ]);
  });

  it('utilise l’environnement courant par défaut', () => {
    process.env.NODE_ENV = 'test';

    expect(fichiersEnvironnement()[0]).toBe('.env.test.local');
  });
});

describe('estEnProduction', () => {
  it('vaut vrai seulement en production', () => {
    process.env.NODE_ENV = 'production';

    expect(estEnProduction()).toBe(true);
  });

  it('vaut faux en développement', () => {
    process.env.NODE_ENV = 'development';

    expect(estEnProduction()).toBe(false);
  });
});

describe('validerEnvironnement', () => {
  it('refuse une variable obligatoire absente', () => {
    expect(() => validerEnvironnement({})).toThrow(
      /DATABASE_URL est obligatoire/,
    );
  });

  it('refuse une URL faite seulement d’espaces', () => {
    expect(() => validerEnvironnement({ DATABASE_URL: '   ' })).toThrow(
      /obligatoire/,
    );
  });

  it('applique les valeurs par défaut sûres et retire les espaces', () => {
    const resultat = validerEnvironnement({
      DATABASE_URL: ` ${URL_VALIDE} `,
    });

    expect(resultat).toEqual({
      NODE_ENV: 'development',
      PORT: 3000,
      DATABASE_URL: URL_SANS_ESPACE,
      DATABASE_LOGGING: false,
    });
  });

  it('convertit PORT et DATABASE_LOGGING depuis les chaînes', () => {
    const resultat = validerEnvironnement({
      NODE_ENV: ' TEST ',
      PORT: '8080',
      DATABASE_URL: URL_VALIDE,
      DATABASE_LOGGING: 'TRUE',
    });

    expect(resultat.NODE_ENV).toBe('test');
    expect(resultat.PORT).toBe(8080);
    expect(resultat.DATABASE_LOGGING).toBe(true);
  });

  it('accepte un booléen déjà converti', () => {
    const resultat = validerEnvironnement({
      DATABASE_URL: URL_VALIDE,
      DATABASE_LOGGING: true,
    });

    expect(resultat.DATABASE_LOGGING).toBe(true);
  });

  it('accepte false écrit en chaîne', () => {
    const resultat = validerEnvironnement({
      DATABASE_URL: URL_VALIDE,
      DATABASE_LOGGING: 'false',
    });

    expect(resultat.DATABASE_LOGGING).toBe(false);
  });

  it('refuse un NODE_ENV inconnu, même non textuel', () => {
    expect(() =>
      validerEnvironnement({
        NODE_ENV: 'recette',
        DATABASE_URL: URL_VALIDE,
      }),
    ).toThrow(/NODE_ENV/);

    expect(() =>
      validerEnvironnement({
        NODE_ENV: 123,
        DATABASE_URL: URL_VALIDE,
      }),
    ).toThrow(/NODE_ENV/);
  });

  it('refuse un PORT non entier', () => {
    expect(() =>
      validerEnvironnement({ DATABASE_URL: URL_VALIDE, PORT: 'abc' }),
    ).toThrow(/PORT doit être un entier/);
  });

  it('refuse un PORT hors bornes', () => {
    expect(() =>
      validerEnvironnement({ DATABASE_URL: URL_VALIDE, PORT: 0 }),
    ).toThrow(/PORT/);

    expect(() =>
      validerEnvironnement({ DATABASE_URL: URL_VALIDE, PORT: 70000 }),
    ).toThrow(/PORT/);
  });

  it('refuse une journalisation qui n’est ni true ni false', () => {
    expect(() =>
      validerEnvironnement({
        DATABASE_URL: URL_VALIDE,
        DATABASE_LOGGING: 'oui',
      }),
    ).toThrow(/DATABASE_LOGGING/);
  });

  it('refuse une DATABASE_URL qui n’est pas une chaîne', () => {
    expect(() => validerEnvironnement({ DATABASE_URL: 42 })).toThrow(
      /DATABASE_URL/,
    );
  });

  it('refuse une URL mal formée', () => {
    expect(() =>
      validerEnvironnement({ DATABASE_URL: 'pas-une-url' }),
    ).toThrow(/mal formée/);
  });

  it('refuse un protocole autre que PostgreSQL', () => {
    expect(() =>
      validerEnvironnement({
        DATABASE_URL: 'mysql://raccourcisseur:secret@localhost:3306/raccourcisseur',
      }),
    ).toThrow(/postgres/);
  });

  it('accepte le protocole postgresql://', () => {
    const resultat = validerEnvironnement({
      DATABASE_URL: 'postgresql://raccourcisseur:secret@localhost:5432/raccourcisseur',
    });

    expect(resultat.DATABASE_URL).toBe(
      'postgresql://raccourcisseur:secret@localhost:5432/raccourcisseur',
    );
  });
});

describe('construireConfiguration', () => {
  it('regroupe les valeurs par domaine', () => {
    const resultat = construireConfiguration({
      NODE_ENV: 'production',
      PORT: '4000',
      DATABASE_URL: URL_VALIDE,
      DATABASE_LOGGING: 'false',
    });

    expect(resultat).toEqual({
      application: {
        nom: NOM_APPLICATION,
        environnement: 'production',
        port: 4000,
      },
      baseDeDonnees: {
        url: URL_VALIDE,
        logging: false,
      },
    });
  });

  it('la fabrique lue par Nest lit process.env', () => {
    process.env.NODE_ENV = 'test';
    process.env.PORT = '3210';
    process.env.DATABASE_URL = URL_VALIDE;
    process.env.DATABASE_LOGGING = 'true';

    expect(configuration()).toEqual({
      application: {
        nom: NOM_APPLICATION,
        environnement: 'test',
        port: 3210,
      },
      baseDeDonnees: {
        url: URL_VALIDE,
        logging: true,
      },
    });
  });
});
