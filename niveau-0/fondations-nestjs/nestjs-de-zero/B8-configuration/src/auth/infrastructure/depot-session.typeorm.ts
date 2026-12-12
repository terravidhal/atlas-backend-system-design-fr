import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SessionUtilisateur } from '../../base-de-donnees/entites/session-utilisateur.entity.js';
import type {
  DepotSession,
  NouvelleSession,
  SessionEnregistree,
} from '../domain/depot-session.js';

// Adaptateur : traduit le contrat du domaine en requêtes TypeORM.
// Le service ne voit jamais `Repository<SessionUtilisateur>`.
@Injectable()
export class DepotSessionTypeOrm implements DepotSession {
  constructor(
    @InjectRepository(SessionUtilisateur)
    private readonly depot: Repository<SessionUtilisateur>,
  ) {}

  async creer(donnees: NouvelleSession): Promise<void> {
    await this.depot.save(
      this.depot.create({
        utilisateurId: String(donnees.utilisateurId),
        jetonHash: donnees.jetonHash,
        expireLe: donnees.expireLe,
      }),
    );
  }

  async trouverParJetonHash(
    jetonHash: string,
  ): Promise<SessionEnregistree | null> {
    const ligne = await this.depot.findOne({ where: { jetonHash } });

    if (!ligne) {
      return null;
    }

    return {
      id: Number(ligne.id),
      utilisateurId: Number(ligne.utilisateurId),
      jetonHash: ligne.jetonHash,
      expireLe: ligne.expireLe,
    };
  }

  async supprimerParJetonHash(jetonHash: string): Promise<void> {
    await this.depot.delete({ jetonHash });
  }
}
