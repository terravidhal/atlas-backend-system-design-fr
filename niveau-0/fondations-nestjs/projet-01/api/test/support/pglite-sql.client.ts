import type { PGlite } from '@electric-sql/pglite';
import type {
  SqlClient,
  SqlResultat,
} from '../../src/database/sql-client.js';

export class PgliteSqlClient implements SqlClient {
  private ferme = false;

  constructor(private readonly db: PGlite) {}

  async query<T = Record<string, unknown>>(
    text: string,
    params: readonly unknown[] = [],
  ): Promise<SqlResultat<T>> {
    const resultat = await this.db.query<T>(text, params as unknown[]);
    return {
      rows: resultat.rows,
      rowCount: resultat.affectedRows ?? resultat.rows.length,
    };
  }

  async end(): Promise<void> {
    if (this.ferme) {
      return;
    }
    this.ferme = true;
    await this.db.close();
  }
}
