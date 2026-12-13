import pg from 'pg';
import type { Pool as PgPool } from 'pg';
import type { SqlClient, SqlResultat } from './sql-client.js';

export class PgSqlClient implements SqlClient {
  private readonly pool: PgPool;

  constructor(connectionString: string) {
    this.pool = new pg.Pool({
      connectionString,
      max: 10,
      connectionTimeoutMillis: 5_000,
      idleTimeoutMillis: 30_000,
    });
  }

  async query<T = Record<string, unknown>>(
    text: string,
    params: readonly unknown[] = [],
  ): Promise<SqlResultat<T>> {
    const resultat = await this.pool.query(text, params as unknown[]);
    return {
      rows: resultat.rows as T[],
      rowCount: resultat.rowCount ?? resultat.rows.length,
    };
  }

  async end(): Promise<void> {
    await this.pool.end();
  }
}
