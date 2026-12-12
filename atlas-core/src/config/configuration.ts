import type { Environment } from './environment.js';
import { validateEnvironment } from './environment.js';

// Stable application name. It does not depend on the environment; it is used by
// logs and by responses that need to identify the service.
export const APPLICATION_NAME = 'atlas-core';

export interface ApplicationConfiguration {
  name: string;
  environment: Environment;
  port: number;
}

export interface DatabaseConfiguration {
  url: string;
  logging: boolean;
}

export interface AuthConfiguration {
  jwtSecret: string;
  accessTokenTtlSeconds: number;
  refreshTokenTtlSeconds: number;
}

export interface PasswordConfiguration {
  memoryKib: number;
  timeCost: number;
  parallelism: number;
}

export interface Configuration {
  application: ApplicationConfiguration;
  database: DatabaseConfiguration;
  auth: AuthConfiguration;
  password: PasswordConfiguration;
}

// Build the typed configuration from a plain variables object. The function is
// pure: it does not read a file itself, so tests can pass exactly what they
// want to check.
export function buildConfiguration(
  variables: Record<string, unknown> = process.env,
): Configuration {
  const valid = validateEnvironment(variables);

  return {
    application: {
      name: APPLICATION_NAME,
      environment: valid.NODE_ENV,
      port: valid.PORT,
    },
    database: {
      url: valid.DATABASE_URL,
      logging: valid.DATABASE_LOGGING,
    },
    auth: {
      jwtSecret: valid.JWT_SECRET,
      accessTokenTtlSeconds: valid.JWT_ACCESS_TTL_SECONDS,
      refreshTokenTtlSeconds: valid.JWT_REFRESH_TTL_SECONDS,
    },
    password: {
      memoryKib: valid.ARGON2_MEMORY_KIB,
      timeCost: valid.ARGON2_TIME_COST,
      parallelism: valid.ARGON2_PARALLELISM,
    },
  };
}

// Factory registered in `ConfigModule.forRoot({ load: [configuration] })`.
// `@nestjs/config` calls it after loading the `.env` files.
export const configuration = (): Configuration => buildConfiguration();
