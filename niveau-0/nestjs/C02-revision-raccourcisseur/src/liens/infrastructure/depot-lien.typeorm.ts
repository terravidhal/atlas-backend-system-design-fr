import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Clic } from '../../base-de-donnees/entites/clic.entity.js';
import { Etiquette } from '../../base-de-donnees/entites/etiquette.entity.js';
import { Lien } from '../../base-de-donnees/entites/lien.entity.js';
import type {
  ChangementsLien,
  DepotLien,
  EtiquetteVue,
  FiltresLiens,
  LienGestion,
  LienVue,
  NouveauLien,
  PageLiens,
  StatistiquesLien,
} from '../domain/depot-lien.js';

// Cette classe est l'adaptateur : elle traduit le contrat du domaine en
// requêtes TypeORM. Le service ne voit jamais `Repository<Lien>`.
@Injectable()
export class DepotLienTypeOrm implements DepotLien {
  constructor(
    @InjectRepository(Lien)
    private readonly liens: Repository<Lien>,
    @InjectRepository(Clic)
    private readonly clics: Repository<Clic>,
    @InjectRepository(Etiquette)
    private readonly etiquettes: Repository<Etiquette>,
  ) {}

  async lister(filtres: FiltresLiens): Promise<PageLiens> {
    // Chargement explicite : on demande les relations dans la même requête que
    // la page. Il n'y a pas de `eager: true` sur les entités.
    const requete = this.liens
      .createQueryBuilder('lien')
      .leftJoinAndSelect('lien.proprietaire', 'proprietaire')
      .leftJoinAndSelect('lien.etiquettes', 'etiquette')
      .distinct(true);

    this.appliquerStatut(requete, filtres.statut ?? 'actif');

    if (filtres.etiquette) {
      // Jointure de filtre séparée de la jointure de chargement. Si on mettait
      // la condition sur l'alias `etiquette`, TypeORM ne chargerait que
      // l'étiquette filtrée et la réponse perdrait les autres.
      requete.innerJoin(
        'lien.etiquettes',
        'etiquette_filtre',
        'etiquette_filtre.slug = :etiquette',
        { etiquette: filtres.etiquette },
      );
    }

    if (filtres.q) {
      // `LIKE` avec un motif paramétré, jamais une concaténation de chaîne :
      // c'est la base qui échappe la valeur, et un `%` saisi par l'utilisateur
      // est traité comme un caractère littéral grâce à `ESCAPE`.
      const motif = `%${echapperLike(filtres.q)}%`;

      requete.andWhere(
        "(lower(lien.code) LIKE :motif ESCAPE '\\' " +
          "OR lower(lien.urlOriginale) LIKE :motif ESCAPE '\\')",
        { motif },
      );
    }

    if (filtres.tri === 'code') {
      requete.orderBy('lien.code', 'ASC');
    } else if (filtres.tri === 'ancien') {
      requete
        .orderBy('lien.creeLe', 'ASC')
        .addOrderBy('lien.id', 'ASC');
    } else {
      requete
        .orderBy('lien.creeLe', 'DESC')
        .addOrderBy('lien.id', 'DESC');
    }

    requete.skip((filtres.page - 1) * filtres.taille).take(filtres.taille);

    const [lignes, total] = await requete.getManyAndCount();

    return { elements: lignes.map(versVue), total };
  }

  async trouverVueParId(id: string): Promise<LienVue | null> {
    const ligne = await this.liens.findOne({
      where: { id },
      relations: { proprietaire: true, etiquettes: true },
    });

    return ligne ? versVue(ligne) : null;
  }

  async trouverParCode(code: string): Promise<LienVue | null> {
    const ligne = await this.liens.findOne({
      where: { code },
      relations: { proprietaire: true, etiquettes: true },
    });

    return ligne ? versVue(ligne) : null;
  }

  async trouverPourGestion(id: string): Promise<LienGestion | null> {
    const ligne = await this.liens.findOne({ where: { id } });

    if (!ligne) {
      return null;
    }

    return {
      id: ligne.id,
      proprietaireId: Number(ligne.proprietaireId),
    };
  }

  async creer(donnees: NouveauLien): Promise<LienVue> {
    const etiquettes = await this.resoudreEtiquettes(donnees.etiquettes);
    const ligne = this.liens.create({
      proprietaireId: String(donnees.proprietaireId),
      code: donnees.code,
      urlOriginale: donnees.urlOriginale,
      expireLe: donnees.expireLe,
      supprimeLe: null,
      etiquettes,
    });
    const enregistree = await this.liens.save(ligne);

    return this.chargerVue(enregistree.id);
  }

  async modifier(
    id: string,
    changements: ChangementsLien,
  ): Promise<LienVue> {
    const ligne = await this.liens.findOne({
      where: { id },
      relations: { etiquettes: true },
    });

    if (!ligne) {
      // Le service a déjà vérifié l'existence avant d'appeler cette méthode.
      throw new Error(`Lien introuvable : ${id}`);
    }

    if (changements.urlOriginale !== undefined) {
      ligne.urlOriginale = changements.urlOriginale;
    }

    if (changements.expireLe !== undefined) {
      ligne.expireLe = changements.expireLe;
    }

    if (changements.etiquettes !== undefined) {
      ligne.etiquettes = await this.resoudreEtiquettes(changements.etiquettes);
    }

    await this.liens.save(ligne);

    return this.chargerVue(id);
  }

  async supprimer(id: string): Promise<void> {
    // Suppression logique : le code reste réservé et les clics restent
    // lisibles pour les statistiques.
    await this.liens.update({ id }, { supprimeLe: new Date() });
  }

  async enregistrerClic(lienId: string): Promise<void> {
    await this.clics.save(this.clics.create({ lienId }));
  }

  async statistiquesLien(lienId: string): Promise<StatistiquesLien> {
    const ligne = await this.clics
      .createQueryBuilder('clic')
      .select('COUNT(*)::int', 'total')
      .addSelect('MIN(clic.cliqueLe)', 'premier')
      .addSelect('MAX(clic.cliqueLe)', 'dernier')
      .where('clic.lienId = :lienId', { lienId })
      .getRawOne<{
        total: number;
        premier: Date | string | null;
        dernier: Date | string | null;
      }>();

    return {
      totalClics: Number(ligne?.total ?? 0),
      premierClicLe: ligne?.premier ? new Date(ligne.premier) : null,
      dernierClicLe: ligne?.dernier ? new Date(ligne.dernier) : null,
    };
  }

  async listerEtiquettes(): Promise<EtiquetteVue[]> {
    const lignes = await this.etiquettes.find({ order: { nom: 'ASC' } });

    return lignes.map(versEtiquetteVue);
  }

  // Recharge une ligne avec ses relations pour renvoyer la même forme que la
  // liste. Une écriture ne doit pas produire une réponse différente d'une
  // lecture.
  private async chargerVue(id: string): Promise<LienVue> {
    const ligne = await this.liens.findOneOrFail({
      where: { id },
      relations: { proprietaire: true, etiquettes: true },
    });

    return versVue(ligne);
  }

  private async resoudreEtiquettes(slugs: string[]): Promise<Etiquette[]> {
    const uniques = [...new Set(slugs)];
    const resultat: Etiquette[] = [];

    for (const slug of uniques) {
      let etiquette = await this.etiquettes.findOne({ where: { slug } });

      if (!etiquette) {
        etiquette = await this.etiquettes.save(
          this.etiquettes.create({
            nom: slug,
            slug,
          }),
        );
      }

      resultat.push(etiquette);
    }

    return resultat;
  }

  private appliquerStatut(
    requete: ReturnType<Repository<Lien>['createQueryBuilder']>,
    statut: 'actif' | 'expire' | 'supprime',
  ): void {
    if (statut === 'supprime') {
      requete.andWhere('lien.supprimeLe IS NOT NULL');
      return;
    }

    requete.andWhere('lien.supprimeLe IS NULL');

    if (statut === 'expire') {
      requete.andWhere(
        'lien.expireLe IS NOT NULL AND lien.expireLe <= now()',
      );
      return;
    }

    requete.andWhere(
      '(lien.expireLe IS NULL OR lien.expireLe > now())',
    );
  }
}

// PostgreSQL renvoie les bigint en texte. On convertit à la frontière de
// l'infrastructure pour que le reste du code manipule des nombres.
function versVue(ligne: Lien): LienVue {
  return {
    id: ligne.id,
    code: ligne.code,
    urlOriginale: ligne.urlOriginale,
    expireLe: ligne.expireLe,
    supprimeLe: ligne.supprimeLe,
    proprietaireId: Number(ligne.proprietaireId),
    proprietaire: {
      id: Number(ligne.proprietaire.id),
      nom: ligne.proprietaire.nom,
    },
    // L'ordre des étiquettes ne dépend pas de l'ordre d'insertion en base :
    // on trie sur le nom pour une réponse stable et testable.
    etiquettes: ligne.etiquettes
      .map(versEtiquetteVue)
      .sort((a, b) => a.nom.localeCompare(b.nom)),
    creeLe: ligne.creeLe,
  };
}

function versEtiquetteVue(etiquette: Etiquette): EtiquetteVue {
  return {
    id: Number(etiquette.id),
    nom: etiquette.nom,
    slug: etiquette.slug,
  };
}

// `%` et `_` sont des jokers SQL. On les préfixe d'un antislash pour qu'une
// recherche comme « 100% » reste une recherche littérale. L'antislash lui-même
// est échappé pour ne pas produire une séquence ambiguë.
function echapperLike(texte: string): string {
  return texte.replace(/[\\%_]/g, '\\$&');
}

// PostgreSQL signale une violation de contrainte d'unicité par le code
// `23505`. TypeORM peut placer l'information sur l'erreur elle-même ou sur
// `driverError` : on vérifie les deux.
export function estViolationUnicite(erreur: unknown): boolean {
  if (typeof erreur !== 'object' || erreur === null) {
    return false;
  }

  const brute = erreur as {
    code?: string;
    driverError?: { code?: string };
  };
  const code = brute.code ?? brute.driverError?.code;

  return code === '23505';
}
