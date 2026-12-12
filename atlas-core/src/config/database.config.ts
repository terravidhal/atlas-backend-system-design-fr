import type { DataSourceOptions } from 'typeorm';
import type { DatabaseConfiguration } from './configuration.js';
import { buildConfiguration } from './configuration.js';
import { RefreshTokenEntity } from '../database/entities/refresh-token.entity.js';
import { TaskEntity } from '../database/entities/task.entity.js';
import { UserEntity } from '../database/entities/user.entity.js';
import { WorkspaceMemberEntity } from '../database/entities/workspace-member.entity.js';
import { WorkspaceEntity } from '../database/entities/workspace.entity.js';

// In development the TypeORM CLI reads migrations as TypeScript.
export const DEVELOPMENT_MIGRATIONS = ['migrations/*.ts'];
// In production the Docker image only ships compiled JavaScript:
// `npm run build` writes migrations to `dist/migrations/`.
export const PRODUCTION_MIGRATIONS = ['dist/migrations/*.js'];

// Options shared by the application, the migration CLI and the tests.
// `synchronize: false` is deliberate: the schema only changes through a
// migration. The URL and logging come from validated configuration, never from
// a guessed value in this file. The migrations path is a parameter so the app
// can pass none while the CLI and tests choose their own.
export function buildDataSourceOptions(
  database: DatabaseConfiguration,
  migrations: DataSourceOptions['migrations'] = DEVELOPMENT_MIGRATIONS,
): DataSourceOptions {
  return {
    type: 'postgres',
    url: database.url,
    entities: [
      TaskEntity,
      UserEntity,
      WorkspaceEntity,
      WorkspaceMemberEntity,
      RefreshTokenEntity,
    ],
    migrations,
    migrationsTableName: 'migrations',
    synchronize: false,
    migrationsRun: false,
    logging: database.logging,
    // The pg pool size is explicit instead of relying on its default of 10.
    // Measurement runs change it through the environment (DB_POOL_MAX); the
    // measured default is 20; a run can override it.
    extra: { max: database.poolMax },
  };
}

// Used by the TypeORM CLI, which does not go through Nest. In production the
// compiled migrations are targeted so the final image needs neither TypeScript
// nor `tsx`.
export function optionsFromEnvironment(): DataSourceOptions {
  const configuration = buildConfiguration();
  const production = configuration.application.environment === 'production';

  return buildDataSourceOptions(
    configuration.database,
    production ? PRODUCTION_MIGRATIONS : DEVELOPMENT_MIGRATIONS,
  );
}
