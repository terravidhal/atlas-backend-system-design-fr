import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { Categorie } from '../../base-de-donnees/entites/categorie.entity.js';
import { Materiel } from '../../base-de-donnees/entites/materiel.entity.js';
import type {
  DepotStatistiques,
  StatistiquesMateriels,
  TotalParCategorie,
  TotalParEtat,
} from '../domain/depot-statistiques.js';

// Adaptateur : il traduit les statistiques en requêtes d'agrégation. Le service
// ne voit ni SQL ni `Repository`. On ne charge jamais toutes les lignes en
// mémoire pour compter : c'est la base qui agrège.
@Injectable()
export class DepotStatistiquesTypeOrm implements DepotStatistiques {
  constructor(
    @InjectRepository(Materiel)
    private readonly materiels: Repository<Materiel>,
    @InjectRepository(Categorie)
    private readonly categories: Repository<Categorie>,
  ) {}

  async calculerMateriels(): Promise<StatistiquesMateriels> {
    const [
      totalVisibles,
      totalCategories,
      parEtat,
      parCategorie,
      sansCategorie,
      dernierePublication,
    ] = await Promise.all([
      this.materiels.count({ where: { masqueLe: IsNull() } }),
      this.categories.count(),
      this.compterParEtat(),
      this.compterParCategorie(),
      this.compterSansCategorie(),
      this.trouverDernierePublication(),
    ]);

    return {
      total_visibles: totalVisibles,
      total_categories: totalCategories,
      par_etat: parEtat,
      par_categorie: parCategorie,
      sans_categorie: sansCategorie,
      derniere_publication_le: dernierePublication,
    };
  }

  private async compterParEtat(): Promise<TotalParEtat[]> {
    // Une seule requête agrégée : GROUP BY et COUNT. L'index partiel
    // `materiel_visible_etat_cree_idx` peut servir à un parcours d'index.
    const lignes = await this.materiels
      .createQueryBuilder('materiel')
      .select('materiel.etat', 'etat')
      .addSelect('COUNT(*)::int', 'total')
      .where('materiel.masqueLe IS NULL')
      .groupBy('materiel.etat')
      .orderBy('materiel.etat', 'ASC')
      .getRawMany<{ etat: string; total: number }>();

    return lignes.map((ligne) => ({
      etat: ligne.etat,
      total: Number(ligne.total),
    }));
  }

  private async compterParCategorie(): Promise<TotalParCategorie[]> {
    // `leftJoin` et non `innerJoin` : une catégorie sans matériel visible doit
    // apparaître avec un total de zéro. La condition `masque_le IS NULL` est
    // dans la jointure, pas dans un `where`, sinon elle transformerait la
    // jointure externe en jointure interne.
    const lignes = await this.categories
      .createQueryBuilder('categorie')
      .leftJoin(
        'categorie.materiels',
        'materiel',
        'materiel.masqueLe IS NULL',
      )
      .select('categorie.id', 'id')
      .addSelect('categorie.nom', 'nom')
      .addSelect('categorie.slug', 'slug')
      .addSelect('COUNT(materiel.id)::int', 'total')
      .groupBy('categorie.id')
      .addGroupBy('categorie.nom')
      .addGroupBy('categorie.slug')
      .orderBy('categorie.nom', 'ASC')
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
      total: Number(ligne.total),
    }));
  }

  private async compterSansCategorie(): Promise<number> {
    return this.materiels
      .createQueryBuilder('materiel')
      .leftJoin('materiel.categories', 'categorie')
      .where('materiel.masqueLe IS NULL')
      .andWhere('categorie.id IS NULL')
      .getCount();
  }

  private async trouverDernierePublication(): Promise<string | null> {
    const ligne = await this.materiels
      .createQueryBuilder('materiel')
      .select('MAX(materiel.creeLe)', 'derniere')
      .where('materiel.masqueLe IS NULL')
      .getRawOne<{ derniere: Date | string | null }>();

    if (!ligne?.derniere) {
      return null;
    }

    return new Date(ligne.derniere).toISOString();
  }
}
