import {
  Global,
  Inject,
  Module,
  OnApplicationShutdown,
} from '@nestjs/common';
import { PostgresLienRepository } from '../liens/infrastructure/postgres-lien.repository.js';
import { LIEN_REPOSITORY } from '../liens/domain/lien.repository.js';
import { PgSqlClient } from './pg-sql.client.js';
import { SQL_CLIENT, type SqlClient } from './sql-client.js';

@Global()
@Module({
  providers: [
    {
      provide: SQL_CLIENT,
      useFactory: (): SqlClient => {
        const url = process.env.DATABASE_URL;
        if (!url) {
          throw new Error(
            'DATABASE_URL est obligatoire pour démarrer l’API en production.',
          );
        }
        return new PgSqlClient(url);
      },
    },
    {
      provide: LIEN_REPOSITORY,
      useFactory: (sql: SqlClient) => new PostgresLienRepository(sql),
      inject: [SQL_CLIENT],
    },
  ],
  exports: [SQL_CLIENT, LIEN_REPOSITORY],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(@Inject(SQL_CLIENT) private readonly sql: SqlClient) {}

  async onApplicationShutdown(): Promise<void> {
    await this.sql.end?.();
  }
}
