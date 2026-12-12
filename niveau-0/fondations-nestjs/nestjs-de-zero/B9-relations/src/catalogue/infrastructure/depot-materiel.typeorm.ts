import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import type {
  DepotMateriel,
  MaterielVue,
  PageMateriels,
} from '../domain/depot-materiel.js';
import { Materiel } from '../../base-de-donnees/entites/materiel.entity.js';

// Cette classe est l'adaptateur : elle traduit le contrat du domaine en
// requêtes TypeORM. Le service ne voit jamais `Repository<Materiel>`.
@Injectable()
export class DepotMaterielTypeOrm implements DepotMateriel {
  constructor(
    @InjectRepository(Materiel)
    private readonly depot: Repository<Materiel>,
  ) {}

  async listerVisibles(
    page: number,
    taille: number,
    categorie?: string,
  ): Promise<PageMateriels> {
    // Chargement explicite : on demande les relations dans la même requête
    // que la page. Il n'y a pas de `eager: true` sur les entités, donc une
    // lecture sans `leftJoinAndSelect` ou sans `relations` ne les charge pas.
    const requete = this.depot
      .createQueryBuilder('materiel')
      .leftJoinAndSelect('materiel.proprietaire', 'proprietaire')
      .leftJoinAndSelect('materiel.categories', 'categorie')
      .where('materiel.masqueLe IS NULL')
      .orderBy('materiel.creeLe', 'DESC')
      .addOrderBy('materiel.id', 'DESC')
      .skip((page - 1) * taille)
      .take(taille);

    // `distinct` évite de compter deux fois un matériel qui a deux catégories.
    requete.distinct(true);

    if (categorie) {
      // Jointure de filtre séparée de la jointure de chargement. Si on mettait
      // la condition sur l'alias `categorie`, TypeORM ne chargerait que la
      // catégorie filtrée et la réponse perdrait les autres catégories du
      // matériel.
      requete.innerJoin(
        'materiel.categories',
        'categorie_filtre',
        'categorie_filtre.slug = :categorie',
        { categorie },
      );
    }

    const [lignes, total] = await requete.getManyAndCount();

    return { elements: lignes.map(versVue), total };
  }

  async trouverVisibleParId(id: number): Promise<MaterielVue | null> {
    // Ici aussi, le chargement est explicite. Une fiche a besoin du
    // propriétaire et des catégories ; on les demande en une seule requête.
    const ligne = await this.depot.findOne({
      where: { id: String(id), masqueLe: IsNull() },
      relations: { proprietaire: true, categories: true },
    });

    return ligne ? versVue(ligne) : null;
  }
}

// PostgreSQL renvoie les bigint en texte. On convertit à la frontière de
// l'infrastructure pour que le reste du code manipule des nombres.
function versVue(ligne: Materiel): MaterielVue {
  return {
    id: Number(ligne.id),
    proprietaireId: Number(ligne.proprietaireId),
    proprietaire: {
      id: Number(ligne.proprietaire.id),
      nom: ligne.proprietaire.nom,
    },
    nom: ligne.nom,
    etat: ligne.etat,
    description: ligne.description,
    // L'ordre des catégories ne dépend pas de l'ordre d'insertion en base :
    // on trie sur le nom pour une réponse stable et testable.
    categories: ligne.categories
      .map((categorie) => ({
        id: Number(categorie.id),
        nom: categorie.nom,
        slug: categorie.slug,
      }))
      .sort((a, b) => a.nom.localeCompare(b.nom)),
    creeLe: ligne.creeLe,
  };
}
