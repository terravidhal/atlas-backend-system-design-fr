export const SQL_CLIENT = Symbol('SQL_CLIENT');

export interface SqlResultat<T> {
  rows: T[];
  rowCount: number;
}

export interface SqlClient {
  query<T = Record<string, unknown>>(
    text: string,
    params?: readonly unknown[],
  ): Promise<SqlResultat<T>>;
  end?(): Promise<void>;
}
