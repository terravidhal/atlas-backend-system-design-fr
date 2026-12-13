import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

// Résultat de la sonde de disponibilité. Il ne contient aucun secret : ni URL
// de base, ni identifiant, ni version interne.
export interface EtatDisponibilite {
  statut: 'ok';
  base: 'ok';
}

// La sonde de disponibilité (readiness) vérifie la dépendance indispensable :
// PostgreSQL. La sonde de vie (liveness), elle, reste dans le contrôleur et ne
// touche à rien. Un orchestrateur peut ainsi redémarrer un processus vivant mais
// ne pas redémarrer tout un conteneur parce que la base est momentanément lente.
@Injectable()
export class SanteService {
  private readonly journal = new Logger(SanteService.name);

  constructor(
    @InjectDataSource() private readonly base: DataSource,
  ) {}

  async verifierDisponibilite(): Promise<EtatDisponibilite> {
    try {
      // `SELECT 1` est la requête la plus petite qui prouve une connexion
      // utilisable. Elle ne lit aucune table et ne dépend pas du schéma.
      await this.base.query('SELECT 1');
    } catch (erreur) {
      // Le détail technique reste dans les logs du serveur. Le client reçoit un
      // problème RFC 9457 neutre, sans adresse de base ni message du pilote.
      this.journal.warn(
        'Base indisponible pour la sonde de disponibilité',
        erreur instanceof Error ? erreur.message : String(erreur),
      );

      throw new ServiceUnavailableException({
        type: 'https://exemple.test/problem/base-indisponible',
        title: 'Service indisponible',
        status: 503,
        detail: 'La base de données ne répond pas pour le moment.',
      });
    }

    return { statut: 'ok', base: 'ok' };
  }
}
