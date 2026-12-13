import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThanOrEqual, Repository } from 'typeorm';
import { Clic } from '../../base-de-donnees/entites/clic.entity.js';
import { Etiquette } from '../../base-de-donnees/entites/etiquette.entity.js';
import { Lien } from '../../base-de-donnees/entites/lien.entity.js';
import type {
  DepotStatistiques,
  StatistiquesLiens,
  TotalParEtiquette,
} from '../domain/depot-statistiques.js';

// Adaptateur : il traduit les statistiques en requêtes d'agrégation. Le service
// ne voit ni SQL ni `Repository`. On ne charge jamais toutes les lignes en
// mémoire pour compter : c'est la base qui agrège.
@Injectable()
export class DepotStatistiquesTypeOrm implements DepotStatistiques {
  constructor(
    @InjectRepository(Lien)
    private readonly liens: Repository<Lien>,
    @InjectRepository(Clic)
    private readonly clics: Repository<Clic>,
    @InjectRepository(Etiquette)
    private readonly etiquettes: Repository<Etiquette>,
  ) {}

  async calculerLiens(): Promise<StatistiquesLiens> {
    const depuisSeptJours = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [
      totalLiens,
      totalLiensActifs,
      totalClics,
      totalEtiquettes,
      parEtiquette,
      clicsRecents,
    ] = await Promise.all([
      this.liens.count(),
      this.liens
        .createQueryBuilder('lien')
        .where('lien.supprimeLe IS NULL')
        .andWhere('(lien.expireLe IS NULL OR lien.expireLe > now())')
        .getCount(),
      this.clics.count(),
      this.etiquettes.count(),
      this.compterParEtiquette(),
      this.clics.count({
        where: { cliqueLe: MoreThanOrEqual(depuisSeptJours) },
      }),
    ]);

    return {
      total_liens: totalLiens,
      total_liens_actifs: totalLiensActifs,
      total_clics: totalClics,
      total_etiquettes: totalEtiquettes,
      par_etiquette: parEtiquette,
      clics_derniers_7_jours: clicsRecents,
    };
  }

  private async compterParEtiquette(): Promise<TotalParEtiquette[]> {
    // `leftJoin` et non `innerJoin` : une étiquette sans lien actif doit
    // apparaître avec un total de zéro. La condition de visibilité est dans la
    // jointure, pas dans un `where`, sinon elle transformerait la jointure
    // externe en jointure interne.
    const lignes = await this.etiquettes
      .createQueryBuilder('etiquette')
      .leftJoin(
        'etiquette.liens',
        'lien',
        'lien.supprimeLe IS NULL AND (lien.expireLe IS NULL OR lien.expireLe > now())',
      )
      .select('etiquette.id', 'id')
      .addSelect('etiquette.nom', 'nom')
      .addSelect('etiquette.slug', 'slug')
      .addSelect('COUNT(lien.id)::int', 'total')
      .groupBy('etiquette.id')
      .addGroupBy('etiquette.nom')
      .addGroupBy('etiquette.slug')
      .orderBy('etiquette.nom', 'ASC')
      .getRawMany<{
        id: string;
        nom: string;
        slug: string;
        total: number;
      }>();

    return lignes.map((ligne) => ({
      id: Number(ligne.id),
      nom: ligne.nom,
      slug: ligne.slug,
      total_liens: Number(ligne.total),
    }));
  }
}
