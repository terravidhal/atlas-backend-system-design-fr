import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import {
  sessionDe,
  type RequeteAuthentifiee,
} from '../auth/domain/session.js';
import { GardeSession } from '../auth/garde-session.js';
import type { EtiquetteVue, LienVue } from './domain/depot-lien.js';
import type { ResultatPagine } from './domain/resultat-pagine.js';
import { CreerLienDto } from './dto/creer-lien.dto.js';
import { ListerLiensDto } from './dto/lister-liens.dto.js';
import { ModifierLienDto } from './dto/modifier-lien.dto.js';
import { LiensService, presenterLien } from './liens.service.js';

// Forme publique d'un lien. On choisit les champs un par un : une réponse
// n'est pas une ligne de base de données. L'URL courte et le statut sont
// calculés, jamais stockés.
export interface LienReponse {
  id: string;
  code: string;
  url_originale: string;
  url_courte: string;
  statut: string;
  expire_le: string | null;
  supprime_le: string | null;
  proprietaire_id: number;
  proprietaire: { id: number; nom: string };
  etiquettes: EtiquetteVue[];
  cree_le: string;
  total_clics?: number;
  premier_clic_le?: string | null;
  dernier_clic_le?: string | null;
}

@Controller('liens')
export class LiensController {
  constructor(private readonly liens: LiensService) {}

  // GET /liens?page=1&taille=10&q=docs&statut=actif&etiquette=equipe&tri=recent
  // Liste publique des liens. Par défaut, seuls les liens actifs apparaissent.
  @Get()
  async lister(
    @Query() filtres: ListerLiensDto,
  ): Promise<ResultatPagine<LienReponse>> {
    const resultat = await this.liens.lister(filtres);

    return {
      elements: resultat.elements.map(versReponse),
      pagination: resultat.pagination,
    };
  }

  // POST /liens : créer un lien. La garde exige une session ; le propriétaire
  // est pris dans la session, jamais dans le corps.
  @Post()
  @UseGuards(GardeSession)
  async creer(
    @Body() dto: CreerLienDto,
    @Req() requete: RequeteAuthentifiee,
    @Res({ passthrough: true }) reponse: Response,
  ): Promise<LienReponse> {
    const session = sessionDe(requete);
    const lien = await this.liens.creer(session.utilisateur, dto);

    reponse.setHeader('Location', `/liens/${lien.id}`);

    return versReponse(lien);
  }

  // GET /liens/etiquettes : toutes les étiquettes connues. Route déclarée
  // avant `:id`, sinon « etiquettes » serait interprété comme un identifiant.
  @Get('etiquettes')
  async etiquettes(): Promise<{ elements: EtiquetteVue[] }> {
    return { elements: await this.liens.listerEtiquettes() };
  }

  // GET /liens/:id : lire un lien et ses statistiques. La lecture reste
  // possible après suppression logique, pour garder l'historique.
  @Get(':id')
  async lire(
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<LienReponse> {
    const { lien, statistiques } = await this.liens.lire(id);
    const presentation = presenterLien(lien);

    return {
      ...versReponse(lien),
      url_courte: presentation.urlCourte,
      statut: presentation.statut,
      total_clics: statistiques.totalClics,
      premier_clic_le: statistiques.premierClicLe?.toISOString() ?? null,
      dernier_clic_le: statistiques.dernierClicLe?.toISOString() ?? null,
    };
  }

  // PATCH /liens/:id : modifier. Le service vérifie que l'utilisateur est le
  // propriétaire ou un administrateur ; sinon la réponse est un 403.
  @Patch(':id')
  @UseGuards(GardeSession)
  async modifier(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: ModifierLienDto,
    @Req() requete: RequeteAuthentifiee,
  ): Promise<LienReponse> {
    const session = sessionDe(requete);

    return versReponse(
      await this.liens.modifier(id, session.utilisateur, dto),
    );
  }

  // DELETE /liens/:id : suppression logique. Même règle de propriété.
  @Delete(':id')
  @UseGuards(GardeSession)
  @HttpCode(HttpStatus.NO_CONTENT)
  async supprimer(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() requete: RequeteAuthentifiee,
  ): Promise<void> {
    const session = sessionDe(requete);

    await this.liens.supprimer(id, session.utilisateur);
  }
}

function versReponse(vue: LienVue): LienReponse {
  const presentation = presenterLien(vue);

  return {
    id: vue.id,
    code: vue.code,
    url_originale: vue.urlOriginale,
    url_courte: presentation.urlCourte,
    statut: presentation.statut,
    expire_le: vue.expireLe?.toISOString() ?? null,
    supprime_le: vue.supprimeLe?.toISOString() ?? null,
    proprietaire_id: vue.proprietaireId,
    proprietaire: vue.proprietaire,
    etiquettes: vue.etiquettes,
    cree_le: vue.creeLe.toISOString(),
  };
}
