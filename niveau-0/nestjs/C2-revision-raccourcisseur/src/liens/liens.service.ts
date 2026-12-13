import {
  BadRequestException,
  ConflictException,
  GoneException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { accesRefuse } from '../common/erreurs/acces-refuse.js';
import type { UtilisateurVue } from '../utilisateurs/domain/depot-utilisateur.js';
import type { CreerLienDto } from './dto/creer-lien.dto.js';
import type { ListerLiensDto } from './dto/lister-liens.dto.js';
import type { ModifierLienDto } from './dto/modifier-lien.dto.js';
import {
  CODE_PATTERN,
  CODES_RESERVES,
  genererCodeCourt,
  validerCodeCourt,
} from './domain/code-court.js';
import {
  DEPOT_LIEN,
  type ChangementsLien,
  type DepotLien,
  type EtiquetteVue,
  type LienVue,
  type StatistiquesLien,
} from './domain/depot-lien.js';
import { validerExpiration } from './domain/expiration.js';
import { calculerStatut } from './domain/lien.js';
import type { ResultatPagine } from './domain/resultat-pagine.js';
import { construireUrlCourte } from './domain/url-courte.js';
import { validerUrlOriginale } from './domain/url-originale.js';
import { estViolationUnicite } from './infrastructure/depot-lien.typeorm.js';

export interface LienAvecStatistiques {
  lien: LienVue;
  statistiques: StatistiquesLien;
}

@Injectable()
export class LiensService {
  private readonly journal = new Logger(LiensService.name);

  constructor(
    @Inject(DEPOT_LIEN)
    private readonly depot: DepotLien,
  ) {}

  async creer(
    utilisateur: UtilisateurVue,
    dto: CreerLienDto,
  ): Promise<LienVue> {
    const urlOriginale = validerUrlOriginale(dto.url_originale);
    const expireLe = validerExpiration(dto.expire_le);
    const alias = dto.code;
    const estAlias = alias !== undefined;

    let code = estAlias ? validerCodeCourt(alias) : genererCodeCourt();
    const tentatives = estAlias ? 1 : 5;

    for (let tentative = 0; tentative < tentatives; tentative += 1) {
      try {
        return await this.depot.creer({
          proprietaireId: utilisateur.id,
          code,
          urlOriginale,
          expireLe,
          etiquettes: dto.etiquettes ?? [],
        });
      } catch (erreur) {
        if (!estViolationUnicite(erreur)) {
          throw erreur;
        }

        if (estAlias) {
          throw new ConflictException({
            type: 'https://exemple.test/problem/code-deja-utilise',
            title: 'Code déjà utilisé',
            status: 409,
            detail: `Le code « ${code} » est déjà pris.`,
            instance: '/liens',
          });
        }

        code = genererCodeCourt();
      }
    }

    throw new ServiceUnavailableException({
      type: 'https://exemple.test/problem/generation-code-impossible',
      title: 'Service indisponible',
      status: 503,
      detail:
        'Impossible de générer un code court unique. Réessaie dans un instant.',
      instance: '/liens',
    });
  }

  async lister(pagination: ListerLiensDto): Promise<ResultatPagine<LienVue>> {
    const { elements, total } = await this.depot.lister(pagination);

    return {
      elements,
      pagination: {
        page: pagination.page,
        taille: pagination.taille,
        total,
        nombre_pages: Math.ceil(total / pagination.taille),
      },
    };
  }

  async lire(id: string): Promise<LienAvecStatistiques> {
    const lien = await this.depot.trouverVueParId(id);

    if (!lien) {
      throw lienIntrouvable(id);
    }

    return {
      lien,
      statistiques: await this.depot.statistiquesLien(id),
    };
  }

  async modifier(
    id: string,
    utilisateur: UtilisateurVue,
    dto: ModifierLienDto,
  ): Promise<LienVue> {
    // On vérifie d'abord les droits, puis la forme. Un utilisateur sans droit
    // n'apprend pas si la ressource existe ou non.
    await this.verifierProprietaire(id, utilisateur);

    if (
      dto.url_originale === undefined &&
      dto.expire_le === undefined &&
      dto.etiquettes === undefined
    ) {
      throw new BadRequestException({
        type: 'https://exemple.test/problem/modification-vide',
        title: 'Requête invalide',
        status: 400,
        detail:
          'Au moins un champ url_originale, expire_le ou etiquettes est requis.',
        instance: `/liens/${id}`,
      });
    }

    const changements: ChangementsLien = {};

    if (dto.url_originale !== undefined) {
      changements.urlOriginale = validerUrlOriginale(dto.url_originale);
    }

    if (dto.expire_le !== undefined) {
      changements.expireLe =
        dto.expire_le === null ? null : validerExpiration(dto.expire_le);
    }

    if (dto.etiquettes !== undefined) {
      changements.etiquettes = dto.etiquettes;
    }

    return this.depot.modifier(id, changements);
  }

  async supprimer(id: string, utilisateur: UtilisateurVue): Promise<void> {
    await this.verifierProprietaire(id, utilisateur);
    await this.depot.supprimer(id);
  }

  async rediriger(code: string): Promise<string> {
    // Un code qui ne respecte pas le format, ou qui est réservé, ne peut pas
    // exister en base : on répond 404 sans requête.
    if (!CODE_PATTERN.test(code) || CODES_RESERVES.has(code)) {
      throw lienIntrouvableParCode();
    }

    const lien = await this.depot.trouverParCode(code);

    if (!lien) {
      throw lienIntrouvableParCode();
    }

    const statut = calculerStatut(lien);

    if (statut !== 'ACTIF') {
      throw new GoneException({
        type: 'https://exemple.test/problem/lien-indisponible',
        title: 'Ressource disparue',
        status: 410,
        detail: 'Ce lien a expiré ou a été désactivé.',
        instance: `/${code}`,
      });
    }

    // Le comptage est best-effort : une panne d'écriture du clic ne doit pas
    // empêcher un visiteur d'atteindre sa destination.
    try {
      await this.depot.enregistrerClic(lien.id);
    } catch (erreur) {
      const message =
        erreur instanceof Error ? erreur.message : String(erreur);
      this.journal.warn(
        `Échec d'enregistrement du clic pour le lien ${lien.id} : ${message}`,
      );
    }

    return lien.urlOriginale;
  }

  listerEtiquettes(): Promise<EtiquetteVue[]> {
    return this.depot.listerEtiquettes();
  }

  private async verifierProprietaire(
    id: string,
    utilisateur: UtilisateurVue,
  ): Promise<void> {
    const lien = await this.depot.trouverPourGestion(id);

    if (!lien) {
      throw lienIntrouvable(id);
    }

    // Un administrateur agit sur toutes les ressources. Un utilisateur
    // ordinaire ne peut agir que sur ce qu'il possède.
    if (
      utilisateur.role !== 'admin' &&
      lien.proprietaireId !== utilisateur.id
    ) {
      throw accesRefuse(
        'Seul le propriétaire de ce lien ou un administrateur peut effectuer cette action.',
      );
    }
  }
}

// La réponse d'un lien inclut son URL courte et son statut calculé. Ces deux
// valeurs ne sont pas stockées : le contrôleur les présente à partir de la vue
// du domaine.
export interface LienPresentation extends LienVue {
  urlCourte: string;
  statut: 'ACTIF' | 'EXPIRE' | 'SUPPRIME';
}

export function presenterLien(lien: LienVue): LienPresentation {
  return {
    ...lien,
    urlCourte: construireUrlCourte(lien.code),
    statut: calculerStatut(lien),
  };
}

function lienIntrouvable(id: string): NotFoundException {
  return new NotFoundException({
    type: 'https://exemple.test/problem/lien-introuvable',
    title: 'Ressource introuvable',
    status: 404,
    detail: `Aucun lien ne correspond à l'identifiant ${id}.`,
    instance: `/liens/${id}`,
  });
}

function lienIntrouvableParCode(): NotFoundException {
  return new NotFoundException({
    type: 'https://exemple.test/problem/lien-introuvable',
    title: 'Ressource introuvable',
    status: 404,
    detail: 'Aucun lien ne correspond à ce code.',
  });
}
