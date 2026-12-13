import type { Logger } from 'typeorm';

// Journal TypeORM qui ne fait qu'une chose : compter les requêtes SQL.
// Il sert au test qui montre qu'une page de liens charge ses relations en un
// nombre constant de requêtes. On ne l'utilise pas dans l'application : le
// dépôt réel garde `logging` piloté par la configuration.
export class CompteurRequetes implements Logger {
  private readonly requetes: string[] = [];

  get nombre(): number {
    return this.requetes.length;
  }

  get sql(): readonly string[] {
    return this.requetes;
  }

  reinitialiser(): void {
    this.requetes.length = 0;
  }

  logQuery(query: string): void {
    this.requetes.push(query);
  }

  logQueryError(_error: string | Error, query: string): void {
    this.requetes.push(query);
  }

  logQuerySlow(_time: number, query: string): void {
    this.requetes.push(query);
  }

  logSchemaBuild(): void {}

  logMigration(): void {}

  log(): void {}
}
