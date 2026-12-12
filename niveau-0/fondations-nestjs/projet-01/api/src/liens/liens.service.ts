import { Inject, Injectable, Logger } from '@nestjs/common';
import { ApplicationError } from '../common/application-error.js';
import { urlCourteDeBase } from '../config.js';
import {
  CODE_PATTERN,
  CODES_RESERVES,
  genererCodeCourt,
  validerCodeCourt,
} from './domain/code-court.js';
import { validerExpiration } from './domain/expiration.js';
import { calculerStatut, type LienAvecStats } from './domain/lien.js';
import {
  LIEN_REPOSITORY,
  type LienRepository,
} from './domain/lien.repository.js';
import { validerUrlOriginale } from './domain/url-originale.js';
import type { CreateLienDto } from './dto/create-lien.dto.js';
import type { ListLiensQueryDto } from './dto/list-liens-query.dto.js';
import type {
  LienPageResponseDto,
  LienResponseDto,
} from './dto/lien-response.dto.js';
import { estViolationUnicite } from './infrastructure/postgres-lien.repository.js';

function versReponse(lien: LienAvecStats): LienResponseDto {
  const base = urlCourteDeBase();
  return {
    id: lien.id,
    code: lien.code,
    url_originale: lien.urlOriginale,
    url_courte: `${base}/${lien.code}`,
    statut: calculerStatut(lien),
    cree_le: lien.creeLe.toISOString(),
    expire_le: lien.expireLe?.toISOString() ?? null,
    supprime_le: lien.supprimeLe?.toISOString() ?? null,
    total_clics: lien.totalClics,
    premier_clic_le: lien.premierClicLe?.toISOString() ?? null,
    dernier_clic_le: lien.dernierClicLe?.toISOString() ?? null,
  };
}

@Injectable()
export class LiensService {
  private readonly logger = new Logger(LiensService.name);

  constructor(
    @Inject(LIEN_REPOSITORY)
    private readonly repository: LienRepository,
  ) {}

  async creer(input: CreateLienDto): Promise<LienResponseDto> {
    const urlOriginale = validerUrlOriginale(input.url_originale);
    const expireLe = validerExpiration(input.expire_le);
    const alias = input.code;
    const estAlias = alias !== undefined;

    let code = estAlias ? validerCodeCourt(alias) : genererCodeCourt();
    const tentatives = estAlias ? 1 : 5;

    for (let tentative = 0; tentative < tentatives; tentative += 1) {
      try {
        const lien = await this.repository.creer({
          code,
          urlOriginale,
          expireLe,
        });
        return versReponse(lien);
      } catch (erreur) {
        if (!estViolationUnicite(erreur)) {
          throw erreur;
        }
        if (estAlias) {
          throw new ApplicationError(
            409,
            'CODE_DEJA_UTILISE',
            `Le code « ${code} » est déjà pris.`,
          );
        }
        code = genererCodeCourt();
      }
    }

    throw new ApplicationError(
      503,
      'GENERATION_CODE_IMPOSSIBLE',
      'Impossible de générer un code court unique. Réessayez.',
    );
  }

  async lister(query: ListLiensQueryDto): Promise<LienPageResponseDto> {
    const page = await this.repository.lister({
      page: query.page,
      limit: query.limit,
      sort: query.sort,
      code: query.code ?? null,
    });

    return {
      items: page.items.map(versReponse),
      page: query.page,
      limit: query.limit,
      total: page.total,
    };
  }

  async lire(id: string): Promise<LienResponseDto> {
    const lien = await this.repository.trouverParId(id);
    if (!lien) {
      throw new ApplicationError(
        404,
        'LIEN_INTROUVABLE',
        'Aucun lien ne correspond à cet identifiant.',
      );
    }
    return versReponse(lien);
  }

  async desactiver(id: string): Promise<void> {
    const desactive = await this.repository.desactiver(id);
    if (!desactive) {
      throw new ApplicationError(
        404,
        'LIEN_INTROUVABLE',
        'Aucun lien ne correspond à cet identifiant.',
      );
    }
  }

  async rediriger(code: string): Promise<string> {
    if (!CODE_PATTERN.test(code) || CODES_RESERVES.has(code)) {
      throw new ApplicationError(
        404,
        'LIEN_INTROUVABLE',
        'Aucun lien ne correspond à ce code.',
      );
    }

    const lien = await this.repository.trouverParCode(code);
    if (!lien) {
      throw new ApplicationError(
        404,
        'LIEN_INTROUVABLE',
        'Aucun lien ne correspond à ce code.',
      );
    }

    const statut = calculerStatut(lien);
    if (statut !== 'ACTIF') {
      throw new ApplicationError(
        410,
        'LIEN_INDISPONIBLE',
        'Ce lien a expiré ou a été désactivé.',
      );
    }

    try {
      await this.repository.enregistrerClic(lien.id);
    } catch (erreur) {
      const message =
        erreur instanceof Error ? erreur.message : String(erreur);
      this.logger.warn(
        `Échec d’enregistrement du clic pour le lien ${lien.id} : ${message}`,
      );
    }

    return lien.urlOriginale;
  }
}
