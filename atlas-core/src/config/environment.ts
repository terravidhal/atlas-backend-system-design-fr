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
  MinLength,
  validateSync,
} from 'class-validator';

// The only environments this service accepts. A typo in NODE_ENV must stop the
// process instead of producing a half-configured application.
export const ENVIRONMENTS = ['development', 'test', 'production'] as const;

export type Environment = (typeof ENVIRONMENTS)[number];

export function isEnvironment(value: unknown): value is Environment {
  return (
    typeof value === 'string' &&
    (ENVIRONMENTS as readonly string[]).includes(value)
  );
}

// NODE_ENV is absent on many developer machines. Default to `development`,
// never `production`: a missing variable must not enable production settings.
export function readEnvironment(
  value: string | undefined = process.env.NODE_ENV,
): Environment {
  const raw = value?.trim().toLowerCase();

  if (!raw) {
    return 'development';
  }

  if (!isEnvironment(raw)) {
    throw new Error(
      `Invalid NODE_ENV: "${value}". Accepted values: ${ENVIRONMENTS.join(
        ', ',
      )}.`,
    );
  }

  return raw;
}

export function environmentFiles(
  environment: Environment = readEnvironment(),
): string[] {
  return [
    `.env.${environment}.local`,
    `.env.${environment}`,
    '.env.local',
    '.env',
  ];
}

export function isProduction(): boolean {
  return readEnvironment() === 'production';
}

// The validation schema. Each property describes one expected variable: type,
// allowed value and a readable message.
export class EnvironmentVariables {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsIn(ENVIRONMENTS, {
    message: `NODE_ENV must be one of ${ENVIRONMENTS.join(', ')}.`,
  })
  NODE_ENV: Environment = 'development';

  @Type(() => Number)
  @IsInt({ message: 'PORT must be an integer.' })
  @Min(1, { message: 'PORT must be greater than or equal to 1.' })
  @Max(65535, { message: 'PORT must be less than or equal to 65535.' })
  PORT = 3000;

  @IsString({ message: 'DATABASE_URL must be a string.' })
  @IsNotEmpty({
    message:
      'DATABASE_URL is required. Copy .env.example to .env and adapt the value.',
  })
  DATABASE_URL!: string;

  @Transform(({ value }: { value: unknown }) => {
    if (typeof value === 'boolean') {
      return value;
    }

    if (typeof value === 'string') {
      const text = value.trim().toLowerCase();

      if (text === 'true') {
        return true;
      }

      if (text === 'false') {
        return false;
      }
    }

    return value;
  })
  @IsBoolean({ message: 'DATABASE_LOGGING must be true or false.' })
  DATABASE_LOGGING = false;

  // Secret used to sign HS256 access tokens. It is required and must be long
  // enough: a short or absent secret would make every token forgeable. The
  // value never appears in a log or an error message.
  @IsString({ message: 'JWT_SECRET must be a string.' })
  @IsNotEmpty({
    message:
      'JWT_SECRET is required. Copy .env.example to .env and set a random value of at least 32 characters.',
  })
  @MinLength(32, {
    message: 'JWT_SECRET must be at least 32 characters long.',
  })
  JWT_SECRET!: string;

  @Type(() => Number)
  @IsInt({ message: 'JWT_ACCESS_TTL_SECONDS must be an integer.' })
  @Min(60, { message: 'JWT_ACCESS_TTL_SECONDS must be at least 60.' })
  @Max(86400, { message: 'JWT_ACCESS_TTL_SECONDS must be at most 86400.' })
  JWT_ACCESS_TTL_SECONDS = 900;

  @Type(() => Number)
  @IsInt({ message: 'JWT_REFRESH_TTL_SECONDS must be an integer.' })
  @Min(3600, { message: 'JWT_REFRESH_TTL_SECONDS must be at least 3600.' })
  @Max(31536000, {
    message: 'JWT_REFRESH_TTL_SECONDS must be at most 31536000.',
  })
  JWT_REFRESH_TTL_SECONDS = 2592000;

  // Argon2id cost. Defaults follow the OWASP minimum: 19 MiB of memory, two
  // passes, one lane. They are configurable so the cost can be measured.
  @Type(() => Number)
  @IsInt({ message: 'ARGON2_MEMORY_KIB must be an integer.' })
  @Min(8192, { message: 'ARGON2_MEMORY_KIB must be at least 8192.' })
  @Max(1048576, { message: 'ARGON2_MEMORY_KIB must be at most 1048576.' })
  ARGON2_MEMORY_KIB = 19456;

  @Type(() => Number)
  @IsInt({ message: 'ARGON2_TIME_COST must be an integer.' })
  @Min(1, { message: 'ARGON2_TIME_COST must be at least 1.' })
  @Max(10, { message: 'ARGON2_TIME_COST must be at most 10.' })
  ARGON2_TIME_COST = 2;

  @Type(() => Number)
  @IsInt({ message: 'ARGON2_PARALLELISM must be an integer.' })
  @Min(1, { message: 'ARGON2_PARALLELISM must be at least 1.' })
  @Max(8, { message: 'ARGON2_PARALLELISM must be at most 8.' })
  ARGON2_PARALLELISM = 1;
}

export interface ValidatedEnvironment {
  NODE_ENV: Environment;
  PORT: number;
  DATABASE_URL: string;
  DATABASE_LOGGING: boolean;
  JWT_SECRET: string;
  JWT_ACCESS_TTL_SECONDS: number;
  JWT_REFRESH_TTL_SECONDS: number;
  ARGON2_MEMORY_KIB: number;
  ARGON2_TIME_COST: number;
  ARGON2_PARALLELISM: number;
}

// Used by `ConfigModule.forRoot({ validate })`. It receives the variables read
// from `.env` files and `process.env`, applies defaults, then throws if a value
// is missing or invalid. Throwing here prevents Nest from starting.
export function validateEnvironment(
  config: Record<string, unknown>,
): ValidatedEnvironment {
  const values = {
    NODE_ENV: config.NODE_ENV ?? 'development',
    PORT: config.PORT ?? 3000,
    DATABASE_URL: config.DATABASE_URL,
    DATABASE_LOGGING: config.DATABASE_LOGGING ?? false,
    JWT_SECRET: config.JWT_SECRET,
    JWT_ACCESS_TTL_SECONDS: config.JWT_ACCESS_TTL_SECONDS ?? 900,
    JWT_REFRESH_TTL_SECONDS: config.JWT_REFRESH_TTL_SECONDS ?? 2592000,
    ARGON2_MEMORY_KIB: config.ARGON2_MEMORY_KIB ?? 19456,
    ARGON2_TIME_COST: config.ARGON2_TIME_COST ?? 2,
    ARGON2_PARALLELISM: config.ARGON2_PARALLELISM ?? 1,
  };

  const instance = plainToInstance(EnvironmentVariables, values, {
    enableImplicitConversion: true,
  });

  const errors = validateSync(instance, {
    whitelist: true,
    forbidUnknownValues: true,
  });

  if (errors.length > 0) {
    const messages = errors.flatMap((error) =>
      Object.values(error.constraints ?? {}),
    );

    throw new Error(`Invalid configuration: ${messages.join(' ')}`);
  }

  const url = instance.DATABASE_URL.trim();
  const jwtSecret = instance.JWT_SECRET.trim();

  if (jwtSecret.length < 32) {
    throw new Error(
      'Invalid configuration: JWT_SECRET must be at least 32 characters long.',
    );
  }

  if (!url) {
    throw new Error(
      'Invalid configuration: DATABASE_URL is required. Copy .env.example to .env and adapt the value.',
    );
  }

  let address: URL;

  try {
    address = new URL(url);
  } catch {
    throw new Error(
      'Invalid configuration: DATABASE_URL is malformed. Example: postgres://user:example@localhost:5432/atlas',
    );
  }

  if (address.protocol !== 'postgres:' && address.protocol !== 'postgresql:') {
    throw new Error(
      'Invalid configuration: DATABASE_URL must start with postgres:// or postgresql://.',
    );
  }

  return {
    NODE_ENV: instance.NODE_ENV,
    PORT: instance.PORT,
    DATABASE_URL: url,
    DATABASE_LOGGING: instance.DATABASE_LOGGING,
    JWT_SECRET: jwtSecret,
    JWT_ACCESS_TTL_SECONDS: instance.JWT_ACCESS_TTL_SECONDS,
    JWT_REFRESH_TTL_SECONDS: instance.JWT_REFRESH_TTL_SECONDS,
    ARGON2_MEMORY_KIB: instance.ARGON2_MEMORY_KIB,
    ARGON2_TIME_COST: instance.ARGON2_TIME_COST,
    ARGON2_PARALLELISM: instance.ARGON2_PARALLELISM,
  };
}
