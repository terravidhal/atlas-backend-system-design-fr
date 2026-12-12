import 'reflect-metadata';
import { plainToInstance, Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsString,
  Max,
  Min,
  validateSync,
} from 'class-validator';

// Les seuls environnements acceptés. Une faute de frappe dans NODE_ENV ne doit
// pas produire une application à moitié configurée : elle arrête le démarrage.
export const ENVIRONNEMENTS = ['development', 'test', 'production'] as const;

export type Environnement = (typeof ENVIRONNEMENTS)[number];

export function estEnvironnementValide(
  valeur: unknown,
): valeur is Environnement {
  return (
    typeof valeur === 'string' &&
    (ENVIRONNEMENTS as readonly string[]).includes(valeur)
  );
}

// NODE_ENV est absent sur beaucoup de machines de développement. On choisit
// `development` par défaut, jamais `production` : une erreur de configuration
// ne doit pas activer les réglages de production par surprise.
export function lireEnvironnement(
  valeur: string | undefined = process.env.NODE_ENV,
): Environnement {
  const brut = valeur?.trim().toLowerCase();

  if (!brut) {
    return 'development';
  }

  if (!estEnvironnementValide(brut)) {
    throw new Error(
      `NODE_ENV invalide : "${valeur}". Valeurs acceptées : ${ENVIRONNEMENTS.join(
        ', ',
      )}.`,
    );
  }

  return brut;
}

// Ordre de priorité des fichiers : le plus précis d'abord. `@nestjs/config` et
// le chargement de la CLI lisent la liste dans cet ordre.
export function fichiersEnvironnement(
  environnement: Environnement = lireEnvironnement(),
): string[] {
  return [
    `.env.${environnement}.local`,
    `.env.${environnement}`,
    '.env.local',
    '.env',
  ];
}

export function estEnProduction(): boolean {
  return lireEnvironnement() === 'production';
}

// Le schéma de validation. Chaque propriété décrit une variable attendue :
// type, valeur autorisée et message lisible en français.
export class VariablesEnvironnement {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsIn(ENVIRONNEMENTS, {
    message: `NODE_ENV doit valoir ${ENVIRONNEMENTS.join(', ')}.`,
  })
  NODE_ENV: Environnement = 'development';

  @Type(() => Number)
  @IsInt({ message: 'PORT doit être un entier.' })
  @Min(1, { message: 'PORT doit être supérieur ou égal à 1.' })
  @Max(65535, { message: 'PORT doit être inférieur ou égal à 65535.' })
  PORT = 3000;

  @IsString({ message: 'DATABASE_URL doit être une chaîne.' })
  @IsNotEmpty({
    message:
      'DATABASE_URL est obligatoire. Copie .env.example vers .env, puis adapte la valeur.',
  })
  DATABASE_URL!: string;

  // dotenv fournit des chaînes. On accepte `true` et `false` sans imposer un
  // format binaire plus obscure. Toute autre valeur est refusée.
  @Transform(({ value }: { value: unknown }) => {
    if (typeof value === 'boolean') {
      return value;
    }

    if (typeof value === 'string') {
      const texte = value.trim().toLowerCase();

      if (texte === 'true') {
        return true;
      }

      if (texte === 'false') {
        return false;
      }
    }

    return value;
  })
  @IsBoolean({ message: 'DATABASE_LOGGING doit valoir true ou false.' })
  DATABASE_LOGGING = false;
}

export interface EnvironnementValide {
  NODE_ENV: Environnement;
  PORT: number;
  DATABASE_URL: string;
  DATABASE_LOGGING: boolean;
}

// Fonction utilisée par `ConfigModule.forRoot({ validate })`. Elle reçoit les
// variables lues dans les fichiers `.env` et dans `process.env`, applique les
// valeurs par défaut, puis lève une erreur si une valeur est absente ou
// invalide. Une erreur ici empêche Nest de démarrer.
export function validerEnvironnement(
  config: Record<string, unknown>,
): EnvironnementValide {
  const valeurs = {
    NODE_ENV: config.NODE_ENV ?? 'development',
    PORT: config.PORT ?? 3000,
    DATABASE_URL: config.DATABASE_URL,
    DATABASE_LOGGING: config.DATABASE_LOGGING ?? false,
  };

  const instance = plainToInstance(VariablesEnvironnement, valeurs, {
    enableImplicitConversion: true,
  });

  const erreurs = validateSync(instance, {
    whitelist: true,
    forbidUnknownValues: true,
  });

  if (erreurs.length > 0) {
    const messages = erreurs.flatMap((erreur) =>
      Object.values(erreur.constraints ?? {}),
    );

    throw new Error(`Configuration invalide : ${messages.join(' ')}`);
  }

  const url = instance.DATABASE_URL.trim();

  if (!url) {
    throw new Error(
      'Configuration invalide : DATABASE_URL est obligatoire. Copie .env.example vers .env, puis adapte la valeur.',
    );
  }

  let adresse: URL;

  try {
    adresse = new URL(url);
  } catch {
    throw new Error(
      'Configuration invalide : DATABASE_URL est mal formée. Exemple : postgres://raccourcisseur:dev_seulement@localhost:5432/raccourcisseur',
    );
  }

  if (adresse.protocol !== 'postgres:' && adresse.protocol !== 'postgresql:') {
    throw new Error(
      'Configuration invalide : DATABASE_URL doit commencer par postgres:// ou postgresql://.',
    );
  }

  return {
    NODE_ENV: instance.NODE_ENV,
    PORT: instance.PORT,
    DATABASE_URL: url,
    DATABASE_LOGGING: instance.DATABASE_LOGGING,
  };
}
