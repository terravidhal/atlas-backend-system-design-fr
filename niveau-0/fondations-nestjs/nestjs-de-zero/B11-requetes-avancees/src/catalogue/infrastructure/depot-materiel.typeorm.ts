import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import type {
  ChangementsMateriel,
  DepotMateriel,
  FiltresMateriels,
  MaterielGestion,
  MaterielVue,
  NouveauMateriel,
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
    filtres: FiltresMateriels,
  ): Promise<PageMateriels> {
    // Chargement explicite : on demande les relations dans la même requête
    // que la page. Il n'y a pas de `eager: true` sur les entités, donc une
    // lecture sans `leftJoinAndSelect` ou sans `relations` ne les charge pas.
    const requete = this.depot
      .createQueryBuilder('materiel')
      .leftJoinAndSelect('materiel.proprietaire', 'proprietaire')
      .leftJoinAndSelect('materiel.categories', 'categorie')
      .where('materiel.masqueLe IS NULL');

    // `distinct` évite de compter deux fois un matériel qui a deux catégories.
    requete.distinct(true);

    if (filtres.categorie) {
      // Jointure de filtre séparée de la jointure de chargement. Si on mettait
      // la condition sur l'alias `categorie`, TypeORM ne chargerait que la
      // catégorie filtrée et la réponse perdrait les autres catégories du
      // matériel. L'index `materiel_categorie_categorie_id_idx` sert ce filtre.
      requete.innerJoin(
        'materiel.categories',
        'categorie_filtre',
        'categorie_filtre.slug = :categorie',
        { categorie: filtres.categorie },
      );
    }

    if (filtres.etat) {
      // L'index partiel `materiel_visible_etat_cree_idx` commence par `etat`,
      // puis suit l'ordre du catalogue. Ce filtre et le tri récent peuvent donc
      // être servis par le même index.
      requete.andWhere('materiel.etat = :etat', { etat: filtres.etat });
    }

    if (filtres.q) {
      // `LIKE` avec un motif paramétré, jamais une concaténation de chaîne :
      // c'est la base qui échappe la valeur, et un `%` saisi par l'utilisateur
      // est traité comme un caractère littéral grâce à `ESCAPE`.
      const motif = `%${echapperLike(filtres.q)}%`;

      requete.andWhere(
        "(lower(materiel.nom) LIKE :motif ESCAPE '\\' " +
          "OR lower(materiel.description) LIKE :motif ESCAPE '\\')",
        { motif },
      );
    }

    if (filtres.tri === 'nom') {
      requete
        .orderBy('materiel.nom', 'ASC')
        .addOrderBy('materiel.id', 'ASC');
    } else {
      requete
        .orderBy('materiel.creeLe', 'DESC')
        .addOrderBy('materiel.id', 'DESC');
    }

    requete.skip((filtres.page - 1) * filtres.taille).take(filtres.taille);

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

  async trouverPourGestion(id: number): Promise<MaterielGestion | null> {
    // On ne filtre pas sur `masqueLe` : le propriétaire doit pouvoir gérer un
    // objet déjà retiré du catalogue public, et l'administrateur aussi.
    const ligne = await this.depot.findOneBy({ id: String(id) });

    if (!ligne) {
      return null;
    }

    return {
      id: Number(ligne.id),
      proprietaireId: Number(ligne.proprietaireId),
    };
  }

  async creer(donnees: NouveauMateriel): Promise<MaterielVue> {
    const ligne = this.depot.create({
      proprietaireId: String(donnees.proprietaireId),
      nom: donnees.nom,
      etat: donnees.etat,
      description: donnees.description,
      masqueLe: null,
    });
    const enregistree = await this.depot.save(ligne);

    return this.chargerVue(enregistree.id);
  }

  async modifier(
    id: number,
    changements: ChangementsMateriel,
  ): Promise<MaterielVue> {
    await this.depot.update({ id: String(id) }, changements);

    return this.chargerVue(String(id));
  }

  async supprimer(id: number): Promise<void> {
    // Suppression logique : la fiche quitte le catalogue public, mais les
    // emprunts passés gardent une référence valide. Les chapitres suivants
    // pourront purger réellement si le besoin apparaît.
    await this.depot.update({ id: String(id) }, { masqueLe: new Date() });
  }

  // Recharge une ligne avec ses relations pour renvoyer la même forme que le
  // catalogue. Une écriture ne doit pas produire une réponse différente d'une
  // lecture.
  private async chargerVue(id: string): Promise<MaterielVue> {
    const ligne = await this.depot.findOneOrFail({
      where: { id },
      relations: { proprietaire: true, categories: true },
    });

    return versVue(ligne);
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

// `%` et `_` sont des jokers SQL. On les préfixe d'un antislash pour qu'une
// recherche comme « 100% » reste une recherche littérale. L'antislash lui-même
// est échappé pour ne pas produire une séquence ambiguë.
function echapperLike(texte: string): string {
  return texte.replace(/[\\%_]/g, '\\$&');
}
